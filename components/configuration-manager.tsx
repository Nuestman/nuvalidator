"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react"
import {
  getConfigurations,
  createConfiguration,
  updateConfiguration,
  deleteConfiguration,
  toggleConfigurationStatus,
  type ConfigurationType,
  type ConfigurationItem,
} from "@/app/actions/configurations"
import { Switch } from "@/components/ui/switch"
import { useRouter } from "next/navigation"
import { ConfirmDialog } from "@/components/confirm-dialog"

interface ConfigurationManagerProps {
  type: ConfigurationType
  title: string
  description: string
  fields?: {
    showBudgetLimit?: boolean // For expense_categories
  }
}

export function ConfigurationManager({ 
  type, 
  title, 
  description,
  fields = {}
}: ConfigurationManagerProps) {
  const [configurations, setConfigurations] = useState<ConfigurationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ConfigurationItem | null>(null)
  const [formLoading, setFormLoading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: number | null }>({ open: false, id: null })
  const router = useRouter()

  const loadConfigurations = async () => {
    setLoading(true)
    setError("")
    try {
      const result = await getConfigurations(type)
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setConfigurations(result.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load configurations")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConfigurations()
  }, [type])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    // Handle checkbox value properly - checkboxes return "on" when checked
    const isActiveValue = formData.get("is_active")
    formData.set("is_active", isActiveValue === "on" ? "true" : "false")
    
    let result

    if (editingItem) {
      result = await updateConfiguration(type, editingItem.id, formData)
    } else {
      result = await createConfiguration(type, formData)
    }

    if (result.error) {
      setError(result.error)
      setFormLoading(false)
    } else {
      setDialogOpen(false)
      setEditingItem(null)
      await loadConfigurations()
      router.refresh()
    }
  }

  const handleEdit = (item: ConfigurationItem) => {
    setEditingItem(item)
    setDialogOpen(true)
  }

  const handleDeleteClick = (id: number) => {
    setConfirmDelete({ open: true, id })
  }

  const handleDeleteConfirm = async () => {
    if (!confirmDelete.id) return

    const result = await deleteConfiguration(type, confirmDelete.id)
    if (result.error) {
      setError(result.error)
      setConfirmDelete({ open: false, id: null })
      setTimeout(() => setError(""), 5000)
    } else {
      await loadConfigurations()
      router.refresh()
      setConfirmDelete({ open: false, id: null })
    }
  }

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    const result = await toggleConfigurationStatus(type, id, !currentStatus)
    if (result.error) {
      setError(result.error)
      setTimeout(() => setError(""), 5000)
    } else {
      await loadConfigurations()
      router.refresh()
    }
  }

  const handleNew = () => {
    setEditingItem(null)
    setDialogOpen(true)
    setError("")
  }

  const handleCloseDialog = () => {
    setDialogOpen(false)
    setEditingItem(null)
    setError("")
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button onClick={handleNew} size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Add New
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-md">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>
                  {editingItem ? `Edit ${title.slice(0, -1)}` : `Add New ${title.slice(0, -1)}`}
                </DialogTitle>
                <DialogDescription>{description}</DialogDescription>
              </DialogHeader>

              {error && (
                <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg mt-4">
                  {error}
                </div>
              )}

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    defaultValue={editingItem?.name || ""}
                    placeholder="Enter name"
                    required
                    disabled={formLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    defaultValue={editingItem?.description || ""}
                    placeholder="Enter description (optional)"
                    disabled={formLoading}
                    rows={3}
                  />
                </div>

                {fields.showBudgetLimit && (
                  <div className="space-y-2">
                    <Label htmlFor="budget_limit">Budget Limit</Label>
                    <Input
                      id="budget_limit"
                      name="budget_limit"
                      type="number"
                      step="0.01"
                      min="0"
                      defaultValue={
                        editingItem && "budget_limit" in editingItem
                          ? editingItem.budget_limit || ""
                          : ""
                      }
                      placeholder="0.00"
                      disabled={formLoading}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="display_order">Display Order</Label>
                  <Input
                    id="display_order"
                    name="display_order"
                    type="number"
                    defaultValue={editingItem?.display_order || 0}
                    min="0"
                    disabled={formLoading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower numbers appear first
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    name="is_active"
                    defaultChecked={editingItem?.is_active !== false}
                    disabled={formLoading}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor="is_active">Active</Label>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseDialog}
                  disabled={formLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={formLoading}>
                  {formLoading ? "Saving..." : editingItem ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      {error && !loading && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : configurations.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No configurations found. Click "Add New" to create one.
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-2 sm:p-4 font-medium text-xs sm:text-sm">Name</th>
                  <th className="text-left p-2 sm:p-4 font-medium text-xs sm:text-sm hidden md:table-cell">Description</th>
                  {fields.showBudgetLimit && (
                    <th className="text-left p-2 sm:p-4 font-medium text-xs sm:text-sm hidden lg:table-cell">Budget Limit</th>
                  )}
                  <th className="text-left p-2 sm:p-4 font-medium text-xs sm:text-sm hidden sm:table-cell">Order</th>
                  <th className="text-left p-2 sm:p-4 font-medium text-xs sm:text-sm">Status</th>
                  <th className="text-right p-2 sm:p-4 font-medium text-xs sm:text-sm">Actions</th>
                </tr>
              </thead>
              <tbody>
                {configurations.map((item) => (
                  <tr key={item.id} className="border-b hover:bg-muted/50">
                    <td className="p-2 sm:p-4 font-medium text-xs sm:text-sm">{item.name}</td>
                    <td className="p-2 sm:p-4 max-w-md truncate text-xs sm:text-sm hidden md:table-cell">
                      {item.description || (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    {fields.showBudgetLimit && (
                      <td className="p-2 sm:p-4 text-xs sm:text-sm hidden lg:table-cell">
                        {"budget_limit" in item && item.budget_limit
                          ? `$${Number(item.budget_limit).toLocaleString()}`
                          : "—"}
                      </td>
                    )}
                    <td className="p-2 sm:p-4 text-xs sm:text-sm hidden sm:table-cell">{item.display_order}</td>
                    <td className="p-2 sm:p-4">
                      <Badge variant={item.is_active ? "default" : "secondary"} className="text-xs">
                        {item.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="p-2 sm:p-4">
                      <div className="flex justify-end gap-1 sm:gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleStatus(item.id, item.is_active)}
                          disabled={item.is_system_role}
                          title={
                            item.is_system_role
                              ? "System roles cannot be deactivated"
                              : ""
                          }
                        >
                          {item.is_active ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(item)}
                          disabled={item.is_system_role}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(item.id)}
                        disabled={item.is_system_role}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete.open}
        onOpenChange={(open) => setConfirmDelete({ open, id: confirmDelete.id })}
        title="Delete Configuration"
        description="Are you sure you want to delete this configuration? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteConfirm}
        variant="destructive"
      />
    </div>
  )
}

