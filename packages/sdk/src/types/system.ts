export interface QueueWorkerStats {
  isRunning: boolean;
  isDraining: boolean;
  totalProcessed: number;
  totalFailed: number;
  lastPollTime: string | null;
  uptimeSeconds: number;
}

export interface HealthResponse {
  status: 'UP';
  uptime: number;
  timestamp: string;
  service: string;
  environment: string;
  worker: QueueWorkerStats | null;
}

export interface ReadinessMemoryStats {
  heapUsedMb: number;
  heapTotalMb: number;
  rssMb: number;
}

export interface ReadinessQueueStats {
  dlqEntries: number;
  worker: QueueWorkerStats | null;
}

export interface ReadinessResponse {
  status: 'READY';
  timestamp: string;
  service: string;
  environment: string;
  memory: ReadinessMemoryStats;
  queue: ReadinessQueueStats;
}
