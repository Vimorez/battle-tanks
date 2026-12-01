import { Component, OnInit, AfterViewInit, OnDestroy, HostListener, ElementRef, ViewChild, inject, DestroyRef, computed, signal, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { ConnectionService } from '../../core/connection.service';
import { MovementService } from '../../core/movement.service';
import { MapEventsService } from '../../core/map-events.service';
import { MapState } from '../../core/map-state.service';
import { MqttService } from '../../core/mqtt.service';
import { loadImages } from './sprite-loader';
import { GameRenderer } from './game-renderer';
import { Bullet, createBullet, advanceBullets } from './bullet';
import { Direction, applyDirection } from '../../core/game-player.model';
import { NgrxPlayer } from '../../store/players.reducer';
import { selectAllNgrxPlayers } from '../../store/players.selectors';
import { PlayersActions } from '../../store/players.actions';
import { ExplosionAnimator } from './explosion-animator';
import { PowerUpManager } from './power-up-manager';

const SPRITE_NAMES = [
  'tank1', 'tank2', 'tank3', 'tank4',
  'block1', 'block2', 'block3', 'block4',
  'explosion1', 'explosion2',
  'lava',
  'Lich_shadow1', 'Background',
  'bullet1', 'bullet2', 'bullet3', 'bullet4'
];
const SPRITE_BASE = '/sprites/';
const POWERUP_INTERVAL_MS = 15000;
const POWERUP_POINTS = 20;
const BULLET_DAMAGE = 25;

@Component({
  selector: 'app-game',
  imports: [],
  templateUrl: './game.html',
  styleUrl: './game.scss'
})
export class Game implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('bgCanvas', { static: true }) bgCanvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('fgCanvas', { static: true }) fgCanvasRef!: ElementRef<HTMLCanvasElement>;

  private connection = inject(ConnectionService);
  private movementService = inject(MovementService);
  private mapEventsService = inject(MapEventsService);
  private mqttService = inject(MqttService);
  private destroyRef = inject(DestroyRef);
  readonly mapState = inject(MapState);
  private store = inject(Store);

  private renderer: GameRenderer | null = null;
  private bulletTimer?: ReturnType<typeof setInterval>;
  private powerUpTimer?: ReturnType<typeof setInterval>;
  private animationFrameId?: number;

  private readonly playersSignal = signal<NgrxPlayer[]>([]);

  private row = 1;
  private col = 1;
  private facing: Direction = 'down';
  private lastMoveTime = 0;
  private readonly moveCooldownMs = 150;

  private bullets: Bullet[] = [];
  private bulletIdCounter = 0;
  private readonly bulletTickMs = 40;

  private readonly explosions = new ExplosionAnimator(() => {});
  private readonly cellVariant = new Map<string, number>();

  private readonly powerUps = new PowerUpManager();
  private lastAppliedCollectId: string | null = null;
  private readonly processedHitIds = new Set<string>();

  private readonly powerUpSpawnedEffect = effect(() => {
    const event = this.mqttService.powerUpSpawned();
    if (event) {
      this.powerUps.setSpawned(event.row, event.col, event.id);
    }
  });

  private readonly powerUpCollectedEffect = effect(() => {
    const event = this.mqttService.powerUpCollected();
    if (event && event.id !== this.lastAppliedCollectId) {
      this.lastAppliedCollectId = event.id;
      this.powerUps.clear();
      this.store.dispatch(PlayersActions.scoreAdded({ playerId: event.playerId, points: POWERUP_POINTS }));
    }
  });

  private readonly playerHitEffect = effect(() => {
    const event = this.mqttService.playerHit();
    if (event && !this.processedHitIds.has(event.id)) {
      this.processedHitIds.add(event.id);
      if (this.processedHitIds.size > 100) {
        this.processedHitIds.clear();
      }
      this.store.dispatch(PlayersActions.damageTaken({ playerId: event.playerId, amount: event.amount }));
    }
  });

    readonly myPlayer = computed(() =>
    this.playersSignal().find((p) => p.id === this.connection.playerId)
  );

  readonly renderPlayers = computed(() =>
    this.playersSignal().map((p) => ({
      id: p.id,
      row: p.position.row,
      col: p.position.col,
      direction: p.direction,
      status: p.status
    }))
  );

  ngOnInit(): void {
    this.store.dispatch(PlayersActions.playerJoined({ playerId: this.connection.playerId }));

    this.store
      .select(selectAllNgrxPlayers)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((players) => {
        this.playersSignal.set(players);
      });

    this.mapEventsService.blockDestroyed$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ row, col }) => {
        this.mapState.destroyCell(row, col);
        this.explosions.trigger(row, col);
        this.redrawBackground();
      });
  }

  async ngAfterViewInit(): Promise<void> {
    const bgCtx = this.bgCanvasRef.nativeElement.getContext('2d');
    const fgCtx = this.fgCanvasRef.nativeElement.getContext('2d');
    if (!bgCtx || !fgCtx) {
      return;
    }

    try {
      const images = await loadImages(SPRITE_NAMES, SPRITE_BASE);
      this.renderer = new GameRenderer(bgCtx, fgCtx, 768, 576, images);
    } catch (err) {
      console.error('Error loading sprites: ', err);
      return;
    }

    this.redrawBackground();

    this.bulletTimer = setInterval(() => this.tickBullets(), this.bulletTickMs);
    this.powerUpTimer = setInterval(() => this.trySpawnPowerUp(), POWERUP_INTERVAL_MS);

    this.startRenderLoop();
  }

  ngOnDestroy(): void {
    if (this.bulletTimer) {
      clearInterval(this.bulletTimer);
    }
    if (this.powerUpTimer) {
      clearInterval(this.powerUpTimer);
    }
    if (this.animationFrameId !== undefined) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

    private startRenderLoop(): void {
    const renderFrame = () => {
      this.renderer?.drawForeground(
        {
          players: this.renderPlayers(),
          explodingCells: this.explosions.cells,
          bullets: this.bullets,
          powerUp: this.powerUps.current
        },
        this.mapState.grid()
      );
      this.animationFrameId = requestAnimationFrame(renderFrame);
    };
    this.animationFrameId = requestAnimationFrame(renderFrame);
  }

  private redrawBackground(): void {
    this.renderer?.drawBackground(this.mapState.grid(), this.cellVariant);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    let direction: Direction | null = null;

    if (key === 'arrowup' || key === 'w') direction = 'up';
    else if (key === 'arrowdown' || key === 's') direction = 'down';
    else if (key === 'arrowleft' || key === 'a') direction = 'left';
    else if (key === 'arrowright' || key === 'd') direction = 'right';
    else if (key === ' ') {
      event.preventDefault();
      this.shoot();
      return;
    } else if (key === 'r') {
      this.reload();
      return;
    } else {
      return;
    }

    event.preventDefault();
    this.facing = direction;
    this.move(direction);
  }

  private move(direction: Direction): void {
    const now = Date.now();
    if (now - this.lastMoveTime < this.moveCooldownMs) {
      return;
    }
    this.lastMoveTime = now;

    const { row: targetRow, col: targetCol } = applyDirection({ row: this.row, col: this.col }, direction);

    const wall = !this.mapState.isWalkable(targetRow, targetCol);
    const occupied = this.playersSignal().some(
      (p) => p.id !== this.connection.playerId && p.position.row === targetRow && p.position.col === targetCol
    );

    if (!wall && !occupied) {
      this.row = targetRow;
      this.col = targetCol;
      this.store.dispatch(
        PlayersActions.playerMoved({
          playerId: this.connection.playerId,
          position: { row: targetRow, col: targetCol },
          direction
        })
      );
      this.movementService.sendPlayerMove(direction);
      this.checkPowerUpPickup();
    }
  }

  private checkPowerUpPickup(): void {
    const current = this.powerUps.current;
    if (current && this.powerUps.isAt(this.row, this.col)) {
      this.powerUps.clear();
      this.mqttService.publishCollectPowerUp(this.connection.playerId, current.id);
    }
  }

  private trySpawnPowerUp(): void {
    if (this.powerUps.current) {
      return;
    }

    const chosen = this.powerUps.pickRandomEmptyCell(this.mapState.grid());
    if (chosen) {
      const id = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      this.mqttService.publishSpawnPowerUp(chosen.row, chosen.col, id);
    }
  }

  private shoot(): void {
    const playerId = this.connection.playerId;
    const player = this.myPlayer();

    if (!player || player.ammo <= 0) {
      console.warn('Out of ammo, press R to reload');
      return;
    }

    this.store.dispatch(PlayersActions.ammoUsed({ playerId }));
    this.bullets.push(createBullet(this.bulletIdCounter++, this.row, this.col, this.facing));
  }

  private tickBullets(): void {
    if (this.bullets.length === 0) {
      return;
    }

    const grid = this.mapState.grid();
    const remaining: Bullet[] = [];

    for (const bullet of this.bullets) {
      const hitPlayer = this.playersSignal().find(
        (p) =>
          p.id !== this.connection.playerId &&
          Math.round(bullet.row) === p.position.row &&
          Math.round(bullet.col) === p.position.col
      );

      if (hitPlayer) {
        this.explosions.trigger(hitPlayer.position.row, hitPlayer.position.col);
        const hitId = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        this.mqttService.publishHitPlayer(hitPlayer.id, BULLET_DAMAGE, hitId);
        continue;
      }

      remaining.push(bullet);
    }

    const result = advanceBullets(remaining, grid);
    this.bullets = result.bullets;

    for (const cell of result.destroyedCells) {
      this.mapState.destroyCell(cell.row, cell.col);
      this.explosions.trigger(cell.row, cell.col);
      this.mapEventsService.sendDestroyBlock(cell.row, cell.col);
      this.store.dispatch(PlayersActions.scoreAdded({ playerId: this.connection.playerId, points: 10 }));
    }

    if (result.destroyedCells.length > 0) {
      this.redrawBackground();
    }
  }

  private reload(): void {
    this.store.dispatch(PlayersActions.ammoReloaded({ playerId: this.connection.playerId }));
  }
}