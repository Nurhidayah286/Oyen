import { landmarks, users, type User, type InsertUser, type Landmark, type InsertLandmark } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getLandmarksByBounds(northEast: { lat: number; lng: number }, southWest: { lat: number; lng: number }): Promise<Landmark[]>;
  createLandmark(landmark: InsertLandmark): Promise<Landmark>;
  getLandmarksBySearch(query: string): Promise<Landmark[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private landmarks: Map<number, Landmark>;
  private currentUserId: number;
  private currentLandmarkId: number;

  constructor() {
    this.users = new Map();
    this.landmarks = new Map();
    this.currentUserId = 1;
    this.currentLandmarkId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getLandmarksByBounds(northEast: { lat: number; lng: number }, southWest: { lat: number; lng: number }): Promise<Landmark[]> {
    const result: Landmark[] = [];
    
    for (const landmark of Array.from(this.landmarks.values())) {
      // Check if landmark is within bounds
      if (
        landmark.latitude >= southWest.lat &&
        landmark.latitude <= northEast.lat &&
        landmark.longitude >= southWest.lng &&
        landmark.longitude <= northEast.lng
      ) {
        result.push(landmark);
      }
    }
    
    console.log(`Found ${result.length} landmarks within bounds`);
    return result;
  }

  async createLandmark(insertLandmark: InsertLandmark): Promise<Landmark> {
    for (const existing of Array.from(this.landmarks.values())) {
      if (existing.title === insertLandmark.title && existing.latitude === insertLandmark.latitude &&
          existing.longitude === insertLandmark.longitude) return existing;
    }
    const id = this.currentLandmarkId++;
    const landmark: Landmark = { 
      ...insertLandmark, 
      id,
      wikipediaUrl: insertLandmark.wikipediaUrl || null,
      imageUrl: insertLandmark.imageUrl || null,
      location: insertLandmark.location || null,
      pageId: insertLandmark.pageId || null
    };
    this.landmarks.set(id, landmark);
    return landmark;
  }

  async getLandmarksBySearch(query: string): Promise<Landmark[]> {
    const searchTerm = query.toLowerCase();
    const result: Landmark[] = [];
    
    for (const landmark of Array.from(this.landmarks.values())) {
      if (
        landmark.title.toLowerCase().includes(searchTerm) ||
        landmark.description.toLowerCase().includes(searchTerm) ||
        (landmark.location && landmark.location.toLowerCase().includes(searchTerm))
      ) {
        result.push(landmark);
      }
    }
    
    return result.slice(0, 10); // Limit to 10 results
  }
}

export const storage = new MemStorage();
