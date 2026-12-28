export type UserRole = "donor" | "recipient" | "hospital" | "volunteer" | "admin";
export type AccountStatus = "active" | "blocked";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  status: AccountStatus;
}

export interface SignUpInput {
  email: string;
  password: string;
  name?: string;
  avatarUrl?: string | null;
  role: Exclude<UserRole, "admin">;
}

export interface SignInInput {
  email: string;
  password: string;
}
