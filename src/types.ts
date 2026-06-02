export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  QUALITY_CONTROLLER = 'quality_controller',
  QUALITY_SUPERVISOR = 'quality_supervisor',
  MAINTENANCE = 'maintenance',
  RECEPTION = 'reception',
  RESERVATIONS = 'reservations',
}

export enum RoomType {
  DOUBLE = 'ثنائي',
  TRIPLE = 'ثلاثي',
  QUAD = 'رباعي',
  KING = 'كينج',
  EXECUTIVE = 'تنفيذي'
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: UserRole;
}

export enum RoomStatus {
  DIRTY = 'dirty',
  INSPECTING = 'inspecting',
  MAINTENANCE = 'maintenance',
  CLEAN = 'clean',
  OCCUPIED = 'occupied',
}

export interface Room {
  id: string;
  number: string;
  status: RoomStatus;
  type?: RoomType;
  lastAuditAt?: string;
  lastCleanedAt?: string;
  currentSupervisor?: string;
  notes?: string;
  isCheckOut?: boolean;
  updatedAt?: string;
}

export enum ItemStatus {
  PENDING = 'pending',
  PASS = 'pass',
  FAIL = 'fail',
}

export enum MaintenanceStatus {
  NOT_STARTED = 'not_started',
  UNDER_WORK = 'under_work',
  FIXED = 'fixed',
}

export interface AuditItem {
  id: string;
  label: string;
  status: ItemStatus;
  reason?: string;
  imageUrl?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  fixed?: boolean;
  roomNumber?: string;
  maintenanceStatus?: MaintenanceStatus;
  reportedBy?: string;
  fixedBy?: string;
}

export interface Zone {
  id: string;
  name: string;
  items: AuditItem[];
}

export interface AuditState {
  zones: Zone[];
  lastUpdated: number;
}

export enum GuestRequestType {
  CLEANING = 'تنظيف',
  AMENITIES = 'أدوات من المستودع',
  OTHER = 'طلبات أخرى'
}

export enum GuestRequestStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed'
}

export interface GuestRequest {
  id: string;
  roomNumber: string;
  type: GuestRequestType;
  details: string;
  status: GuestRequestStatus;
  createdAt: string;
  completedAt?: string;
  completedBy?: string;
}

