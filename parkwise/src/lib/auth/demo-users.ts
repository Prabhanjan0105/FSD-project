import { Role } from "@prisma/client";

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  collegeIdentity: string;
}

export const DEMO_USERS: DemoUser[] = [
  {
    id: "usr_admin_001",
    name: "Admin User",
    email: "admin@parkwise.edu",
    password: "admin123",
    role: Role.ADMIN,
    collegeIdentity: "ADM001",
  },
  {
    id: "usr_enforcement_001",
    name: "John Officer",
    email: "officer@parkwise.edu",
    password: "officer123",
    role: Role.ENFORCEMENT,
    collegeIdentity: "ENF001",
  },
  {
    id: "usr_reviewer_001",
    name: "Sarah Reviewer",
    email: "reviewer@parkwise.edu",
    password: "reviewer123",
    role: Role.REVIEWER,
    collegeIdentity: "REV001",
  },
  {
    id: "usr_owner_001",
    name: "Alex Student",
    email: "student@parkwise.edu",
    password: "student123",
    role: Role.OWNER,
    collegeIdentity: "STU001",
  },
  {
    id: "usr_finance_001",
    name: "Maria Finance",
    email: "finance@parkwise.edu",
    password: "finance123",
    role: Role.FINANCE,
    collegeIdentity: "FIN001",
  },
];

