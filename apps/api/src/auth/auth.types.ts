export interface AuthResult {
  accessToken: string;
}

export interface AuthenticatedUser {
  sub: string;
  email: string;
}
