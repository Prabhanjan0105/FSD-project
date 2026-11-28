"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Select,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
} from "@/components/ui";
import { getRoleLabel } from "@/lib/auth/permissions";
import { Role } from "@prisma/client";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  collegeIdentity?: string | null;
  campusScope?: string | null;
  active: boolean;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  // New user modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("ENFORCEMENT");
  const [collegeId, setCollegeId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const json = await res.json();
      if (json.data) setUsers(json.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const res = await fetch("/api/users");
        const json = await res.json();
        if (!ignore && json.data) setUsers(json.data);
      } catch (err) {
        console.error(err);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          collegeIdentity: collegeId.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create user");
        setSaving(false);
        return;
      }

      setShowModal(false);
      setName("");
      setEmail("");
      setPassword("");
      setCollegeId("");
      loadUsers();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User & Role Administration</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage staff accounts, assign enforcement / reviewer roles, and monitor active sessions.
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Account
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Accounts ({users.length})</CardTitle>
          <CardDescription>
            Authorized operators and student vehicle owners
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading accounts...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-gray-50/50 text-xs font-semibold uppercase text-gray-500">
                  <tr>
                    <th className="py-3 px-4">Operator Name</th>
                    <th className="py-3 px-4">College ID</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Assigned Role</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4 font-semibold text-gray-900">
                        {u.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-gray-500">
                        {u.collegeIdentity || "—"}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{u.email}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-xs rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 border border-blue-200">
                          {getRoleLabel(u.role)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={u.active ? "default" : "secondary"}>
                          {u.active ? "Active" : "Disabled"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900">Create Staff / User Account</h3>

            {error && (
              <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="uName">Full Name</Label>
                <Input
                  id="uName"
                  placeholder="Officer Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="uEmail">Campus Email</Label>
                <Input
                  id="uEmail"
                  type="email"
                  placeholder="jdoe@campus.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="uPw">Initial Password</Label>
                <Input
                  id="uPw"
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="uRole">Role Assignment</Label>
                <Select
                  id="uRole"
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                >
                  <option value="ENFORCEMENT">Enforcement Staff (Field reporting)</option>
                  <option value="REVIEWER">Reviewer (Verify evidence & decide)</option>
                  <option value="ADMIN">Administrator (Full configuration)</option>
                  <option value="FINANCE">Finance Officer (Payment auditing)</option>
                  <option value="OWNER">Vehicle Owner (Student / Staff)</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="uColId">College Identification Code</Label>
                <Input
                  id="uColId"
                  placeholder="ENF002 or STU192"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Creating..." : "Create Account"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

