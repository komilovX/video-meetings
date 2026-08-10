export interface MeetingResult {
  id: string;
  title: string;
  date: Date;
  participants: string[];
  isOwner: boolean;
}
