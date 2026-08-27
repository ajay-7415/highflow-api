import { GhlLocation } from '../entities/ghl-location.entity';

export interface IGhlLocationRepository {
  findById(id: string): Promise<GhlLocation | null>;
  findByLocationId(locationId: string): Promise<GhlLocation | null>;
  listAll(): Promise<GhlLocation[]>;
  save(location: GhlLocation): Promise<GhlLocation>;
  update(location: GhlLocation): Promise<GhlLocation>;
  delete(id: string): Promise<boolean>;
}
