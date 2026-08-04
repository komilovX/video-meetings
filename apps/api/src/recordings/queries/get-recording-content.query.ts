export class GetRecordingContentQuery {
  constructor(
    public readonly meetingId: string,
    public readonly recordingId: string,
    public readonly userId: string,
    public readonly userEmail: string,
  ) {}
}
