import { Injectable, signal, computed, OnDestroy } from '@angular/core';

@Injectable()
export class LatencyTrackerService implements OnDestroy {
  private readonly recentLatencies = signal<number[]>([]);
  private readonly eventTimestamps = signal<number[]>([]);
  private readonly clockTick = signal(0);
  private readonly MAX_SAMPLES = 20;
  private readonly tickTimer: ReturnType<typeof setInterval>;

  constructor() {
    this.tickTimer = setInterval(() => this.clockTick.update((n) => n + 1), 500);
  }

  ngOnDestroy(): void {
    clearInterval(this.tickTimer);
  }

  readonly averageLatencyMs = computed(() => {
    const samples = this.recentLatencies();
    if (samples.length === 0) {
      return 0;
    }
    const sum = samples.reduce((total, value) => total + value, 0);
    return Math.round(sum / samples.length);
  });

  readonly eventsPerSecond = computed(() => {
    this.clockTick();
    const now = Date.now();
    const oneSecondAgo = now - 1000;
    const recentCount = this.eventTimestamps().filter((t) => t > oneSecondAgo).length;
    return recentCount;
  });

  recordLatency(latencyMs: number): void {
    this.recentLatencies.update((samples) => {
      const updated = [...samples, latencyMs];
      return updated.length > this.MAX_SAMPLES ? updated.slice(-this.MAX_SAMPLES) : updated;
    });

    this.eventTimestamps.update((timestamps) => {
      const now = Date.now();
      const updated = [...timestamps, now].filter((t) => t > now - 2000);
      return updated;
    });
  }
}