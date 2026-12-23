export type UserRole = "donor" | "recipient" | "hospital" | "admin";
export type AccountStatus = "active" | "blocked";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
}

export interface SignUpInput {
  email: string;
  password: string;
  name?: string;
  role: Exclude<UserRole, "admin">;
}

export interface SignInInput {
  email: string;
  password: string;
}
