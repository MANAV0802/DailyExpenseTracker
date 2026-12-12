import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { teamDataKeys, useCategories } from '@/hooks/useTeamData';
import { adminService } from '@/services/adminService';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { Button } from '@/components/ui/Button';
import { ShatterOnDismiss } from '@/components/effects';

export function AdminCategoriesPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const qc = useQueryClient();
  const { data: categories = [] } = useCategories(teamId);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#0F9D9A');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !name.trim()) return;
    try {
      await adminService.addCategory(teamId, name.trim(), color);
      setName('');
      qc.invalidateQueries({ queryKey: teamDataKeys.categories(teamId) });
      toast.success('Category added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add category');
    }
  };

  const handleDelete = async (id: string) => {
    if (!teamId) return;
    setDeletingId(id);
    try {
      await adminService.deleteCategory(id);
      toast.success('Category removed');
      window.setTimeout(() => {
        setDeletingId(null);
        qc.invalidateQueries({ queryKey: teamDataKeys.categories(teamId) });
      }, 750);
    } catch (err) {
      setDeletingId(null);
      toast.error(err instanceof Error ? err.message : 'Failed to delete category');
    }
  };

  return (
    <div>
      <AdminNav />
      <div className="space-y-6">
        <Surface padding="lg">
          <h2 className="font-display text-base font-bold text-text">Add Category</h2>
          <form onSubmit={handleAdd} className="mt-3 flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name"
              className="flex-1 rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            />
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-label="Category color"
              className="h-10 w-14 cursor-pointer rounded-md border border-border bg-surface p-1"
            />
            <Button type="submit" variant="accent">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>
        </Surface>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <ShatterOnDismiss key={cat.id} shattered={deletingId === cat.id}>
              <Surface padding="md" className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-sm font-medium text-text">{cat.name}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(cat.id)}>
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </Surface>
            </ShatterOnDismiss>
          ))}
        </div>
      </div>
    </div>
  );
}
