export interface RecordingResult {
  id: string;
  meetingId: string;
  uploaderId: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
}

export interface RecordingListItemResult {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
  uploaderEmail: string;
}

export interface RecordingContentResult {
  storagePath: string;
  originalName: string;
  mimeType: string;
  size: number;
}
