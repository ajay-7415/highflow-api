export interface HealthResponse {
  status: string;
  uptime: number;
  timestamp: string;
  version?: string;
}

export interface ReadinessMemoryStats {
  heapUsedMb: number;
  heapTotalMb: number;
  rssMb: number;
}

export interface ReadinessQueueStats {
  depth: number;
  workerActive: boolean;
}

export interface ReadinessResponse {
  status: string;
  timestamp: string;
  uptimeSeconds: number;
  memory: ReadinessMemoryStats;
  queue: ReadinessQueueStats;
  circuitBreakers?: Record<string, string>;
}
