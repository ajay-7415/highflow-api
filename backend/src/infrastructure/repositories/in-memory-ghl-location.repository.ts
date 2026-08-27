import { injectable } from 'tsyringe';
import { IGhlLocationRepository } from '../../domain/repositories/ghl-location.repository.interface';
import { GhlLocation } from '../../domain/entities/ghl-location.entity';

@injectable()
export class InMemoryGhlLocationRepository implements IGhlLocationRepository {
  private locations: Map<string, GhlLocation> = new Map();

  async findById(id: string): Promise<GhlLocation | null> {
    return this.locations.get(id) || null;
  }

  async findByLocationId(locationId: string): Promise<GhlLocation | null> {
    for (const loc of this.locations.values()) {
      if (loc.locationId === locationId) {
        return loc;
      }
    }
    return null;
  }

  async listAll(): Promise<GhlLocation[]> {
    return Array.from(this.locations.values());
  }

  async save(location: GhlLocation): Promise<GhlLocation> {
    this.locations.set(location.id, location);
    return location;
  }

  async update(location: GhlLocation): Promise<GhlLocation> {
    this.locations.set(location.id, location);
    return location;
  }

  async delete(id: string): Promise<boolean> {
    return this.locations.delete(id);
  }

  public clear(): void {
    this.locations.clear();
  }
}
