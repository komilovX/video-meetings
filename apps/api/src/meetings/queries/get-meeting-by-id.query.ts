export class GetMeetingByIdQuery {
  constructor(
    public readonly id: string,
    public readonly ownerId: string,
    public readonly userEmail: string,
  ) {}
}
