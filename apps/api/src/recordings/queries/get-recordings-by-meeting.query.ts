export class GetRecordingsByMeetingQuery {
  constructor(
    public readonly meetingId: string,
    public readonly userId: string,
    public readonly userEmail: string,
  ) {}
}
