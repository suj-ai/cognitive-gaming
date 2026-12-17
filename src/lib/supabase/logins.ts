/**
 * Supabase Auth signs people in by email, so each username stands for an address on
 * a reserved domain that can never receive mail. The database builds the same address
 * in private.set_login.
 */
const STUDENT_DOMAIN = "students.cognispace.example";

export const studentEmail = (username: string) => `${username.trim().toLowerCase()}@${STUDENT_DOMAIN}`;
