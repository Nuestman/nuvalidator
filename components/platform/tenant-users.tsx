"use client"

import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { CheckCircle2, XCircle, Mail } from "lucide-react"

interface User {
  id: number
  email: string
  full_name: string
  role: string
  is_active: boolean
  email_verified: boolean | null
  created_at: Date
  last_login: Date | null
  roles: string
}

interface UsersProps {
  users: User[]
}

export function Users({ users }: UsersProps) {
  if (users.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No users found</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left p-3 font-medium text-sm text-muted-foreground">Name</th>
            <th className="text-left p-3 font-medium text-sm text-muted-foreground">Email</th>
            <th className="text-left p-3 font-medium text-sm text-muted-foreground">Role</th>
            <th className="text-left p-3 font-medium text-sm text-muted-foreground">Status</th>
            <th className="text-left p-3 font-medium text-sm text-muted-foreground">Created</th>
            <th className="text-left p-3 font-medium text-sm text-muted-foreground">Last Login</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b hover:bg-muted/50 transition-colors">
              <td className="p-3">
                <div className="font-medium text-sm">{user.full_name}</div>
              </td>
              <td className="p-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm">{user.email}</span>
                </div>
              </td>
              <td className="p-3">
                <Badge variant="outline" className="text-xs capitalize">
                  {user.roles || user.role}
                </Badge>
              </td>
              <td className="p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {user.is_active ? (
                    <Badge variant="default" className="bg-green-600 text-xs">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">
                      <XCircle className="h-3 w-3 mr-1" />
                      Inactive
                    </Badge>
                  )}
                  {user.email_verified ? (
                    <Badge variant="outline" className="text-xs">Verified</Badge>
                  ) : (
                    <Badge variant="outline" className="border-yellow-500 text-xs">Unverified</Badge>
                  )}
                </div>
              </td>
              <td className="p-3">
                <span className="text-sm text-muted-foreground">
                  {format(new Date(user.created_at), "MMM d, yyyy")}
                </span>
              </td>
              <td className="p-3">
                <span className="text-sm text-muted-foreground">
                  {user.last_login ? format(new Date(user.last_login), "MMM d, yyyy") : "Never"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

