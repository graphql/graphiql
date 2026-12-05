import { FC, useState } from 'react';
import { Button, Dialog } from '@graphiql/react';
import { useCollectionsStore, collectionsStore } from '../store';

const NEW_COLLECTION = '__new__';

/**
 * The single "Save to collection" dialog. Its open state and the operation
 * being saved live in the collections store, so ⌘S and the save button can open
 * it imperatively via `requestSave`.
 */
export const SaveDialog: FC = () => {
  const { open, name, requestId } = useCollectionsStore(s => s.saveDialog);
  const closeSaveDialog = useCollectionsStore(s => s.actions.closeSaveDialog);

  return (
    <Dialog open={open} onOpenChange={o => !o && closeSaveDialog()}>
      {open && <SaveDialogForm key={requestId} initialName={name} />}
    </Dialog>
  );
};

const SaveDialogForm: FC<{ initialName: string }> = ({ initialName }) => {
  const collections = useCollectionsStore(s => s.collections);
  const closeSaveDialog = useCollectionsStore(s => s.actions.closeSaveDialog);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState(
    () => collections[0]?.id ?? NEW_COLLECTION,
  );
  const [newCollectionName, setNewCollectionName] = useState('New Collection');

  const handleSave = async () => {
    setSaving(true);
    try {
      await collectionsStore.getState().actions.commitSaveDialog({
        name: name || 'Unnamed operation',
        description: description || undefined,
        collectionId:
          selectedCollectionId === NEW_COLLECTION
            ? undefined
            : selectedCollectionId,
        newCollectionName,
      });
    } catch {
      // The editor displays the rejected save; it retains the dirty state.
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog.Header>Save to collection</Dialog.Header>
      <Dialog.Description className="graphiql-sr-only">
        Save the current operation to a collection.
      </Dialog.Description>
      <form
        onSubmit={e => {
          e.preventDefault();
          void handleSave();
        }}
      >
        <Dialog.Body>
          <label className="graphiql-save-dialog-field">
            <span>Operation name</span>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Unnamed operation"
              className="graphiql-form-control graphiql-save-dialog-input"
              autoFocus
            />
          </label>
          <label className="graphiql-save-dialog-field">
            <span>Description</span>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Description (optional)"
              className="graphiql-form-control graphiql-save-dialog-input"
            />
          </label>
          <label className="graphiql-save-dialog-field">
            <span>Collection</span>
            <select
              value={selectedCollectionId}
              onChange={e => setSelectedCollectionId(e.target.value)}
              className="graphiql-form-control graphiql-save-dialog-select"
            >
              <option value={NEW_COLLECTION}>+ New collection</option>
              {collections.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {selectedCollectionId === NEW_COLLECTION && (
            <label className="graphiql-save-dialog-field">
              <span>Collection name</span>
              <input
                type="text"
                value={newCollectionName}
                onChange={e => setNewCollectionName(e.target.value)}
                placeholder="Collection name"
                className="graphiql-form-control graphiql-save-dialog-input"
              />
            </label>
          )}
        </Dialog.Body>
        <Dialog.Footer>
          <Button type="button" disabled={saving} onClick={closeSaveDialog}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </Dialog.Footer>
      </form>
    </>
  );
};
