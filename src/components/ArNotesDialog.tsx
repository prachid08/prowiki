import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRoles } from '@/hooks/useUserRoles';
import { API_BASE_URL } from '@/config/api';
import { Trash2, Plus, StickyNote, Loader2, Pencil, Check, X } from 'lucide-react';
import { format } from 'date-fns';

interface Note {
  id: number;
  customer_id: string;
  entity_code: string;
  note_text: string;
  created_at: string;
  created_by: string;
}

interface ArNotesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  customerName: string;
  entityCode?: string;
}

const MAX_NOTE_LENGTH = 270;

export function ArNotesDialog({
  open,
  onOpenChange,
  customerId,
  customerName,
  entityCode = 'PAS'
}: ArNotesDialogProps) {
  const { user } = useAuth();
  const { canEditArNotes } = useUserRoles();
  const { toast } = useToast();
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Edit state
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');

  const fetchNotes = async () => {
    if (!customerId) return;
    
    try {
      setIsLoading(true);
      const response = await fetch(
        `${API_BASE_URL}/api/ar/notes?customer_id=${encodeURIComponent(customerId)}&entity_code=${encodeURIComponent(entityCode)}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch notes');
      }
      
      const data = await response.json();
      setNotes(data);
    } catch (err) {
      console.error('[ArNotesDialog] Error fetching notes:', err);
      toast({
        title: 'Error',
        description: 'Failed to load notes',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open && customerId) {
      fetchNotes();
      setNewNote('');
      setShowAddForm(false);
      setEditingNoteId(null);
      setEditText('');
    }
  }, [open, customerId, entityCode]);

  const handleAddNote = async () => {
    if (!newNote.trim() || !user?.username) return;
    
    try {
      setIsSaving(true);
      const response = await fetch(`${API_BASE_URL}/api/ar/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: customerId,
          entity_code: entityCode,
          note_text: newNote.trim(),
          user_email: user.username
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to add note');
      }
      
      const addedNote = await response.json();
      setNotes([addedNote, ...notes]);
      setNewNote('');
      setShowAddForm(false);
      
      toast({
        title: 'Note added',
        description: 'Your note has been saved.'
      });
    } catch (err) {
      console.error('[ArNotesDialog] Error adding note:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to add note',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditNote = async (noteId: number) => {
    if (!editText.trim() || !user?.username) return;
    
    try {
      setIsSaving(true);
      const response = await fetch(`${API_BASE_URL}/api/ar/notes/${noteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          note_text: editText.trim(),
          user_email: user.username
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to update note');
      }
      
      const updatedNote = await response.json();
      setNotes(notes.map(n => n.id === noteId ? updatedNote : n));
      setEditingNoteId(null);
      setEditText('');
      
      toast({
        title: 'Note updated',
        description: 'Your note has been saved.'
      });
    } catch (err) {
      console.error('[ArNotesDialog] Error updating note:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to update note',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNote = async (noteId: number) => {
    if (!user?.username) return;
    
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/ar/notes/${noteId}?user_email=${encodeURIComponent(user.username)}`,
        { method: 'DELETE' }
      );
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to delete note');
      }
      
      setNotes(notes.filter(n => n.id !== noteId));
      
      toast({
        title: 'Note deleted',
        description: 'The note has been removed.'
      });
    } catch (err) {
      console.error('[ArNotesDialog] Error deleting note:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to delete note',
        variant: 'destructive'
      });
    }
  };

  const startEditing = (note: Note) => {
    setEditingNoteId(note.id);
    setEditText(note.note_text);
  };

  const cancelEditing = () => {
    setEditingNoteId(null);
    setEditText('');
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'MMM d, yyyy h:mm a');
    } catch {
      return dateStr;
    }
  };

  const formatEmail = (email: string) => {
    // Extract name part before @ for cleaner display
    const name = email.split('@')[0];
    return name.charAt(0).toUpperCase() + name.slice(1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[1300px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StickyNote className="h-5 w-5" />
            Collection notes for {customerName}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Customer ID: {customerId}
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add Note Button/Form - Only for AR users and admins */}
          {canEditArNotes && (
            <div>
              {showAddForm ? (
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Enter your note..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value.slice(0, MAX_NOTE_LENGTH))}
                    className="flex-1"
                    disabled={isSaving}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && newNote.trim()) {
                        handleAddNote();
                      }
                    }}
                  />
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {newNote.length}/{MAX_NOTE_LENGTH}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowAddForm(false);
                      setNewNote('');
                    }}
                    disabled={isSaving}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAddNote}
                    disabled={!newNote.trim() || isSaving}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Save'
                    )}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddForm(true)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Note
                </Button>
              )}
            </div>
          )}

          {/* Notes Table */}
          <ScrollArea className="h-[400px]">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : notes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <StickyNote className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No notes yet</p>
                {canEditArNotes && (
                  <p className="text-sm">Click "Add Note" to create one.</p>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[55%]">Note</TableHead>
                    <TableHead className="w-[15%]">User</TableHead>
                    <TableHead className="w-[18%]">Date</TableHead>
                    {canEditArNotes && (
                      <TableHead className="w-[12%] text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notes.map((note) => (
                    <TableRow key={note.id}>
                      <TableCell className="align-top max-w-[400px]">
                        {editingNoteId === note.id ? (
                          <div className="flex items-center gap-2">
                            <Input
                              value={editText}
                              onChange={(e) => setEditText(e.target.value.slice(0, MAX_NOTE_LENGTH))}
                              className="flex-1"
                              disabled={isSaving}
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey && editText.trim()) {
                                  handleEditNote(note.id);
                                } else if (e.key === 'Escape') {
                                  cancelEditing();
                                }
                              }}
                            />
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {editText.length}/{MAX_NOTE_LENGTH}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleEditNote(note.id)}
                              disabled={!editText.trim() || isSaving}
                            >
                              {isSaving ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4 text-primary" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={cancelEditing}
                              disabled={isSaving}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-sm whitespace-pre-wrap break-words">{note.note_text}</span>
                        )}
                      </TableCell>
                      <TableCell className="align-top text-sm text-muted-foreground">
                        {formatEmail(note.created_by)}
                      </TableCell>
                      <TableCell className="align-top text-sm text-muted-foreground whitespace-nowrap">
                        {formatDate(note.created_at)}
                      </TableCell>
                      {canEditArNotes && (
                        <TableCell className="align-top text-right">
                          {editingNoteId !== note.id && (
                            <div className="flex gap-1 justify-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => startEditing(note)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                onClick={() => handleDeleteNote(note.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
