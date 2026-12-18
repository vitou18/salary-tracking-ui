import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Modal } from './Modal';
import { Textarea } from './Textarea';
import { Toggle } from './Toggle';

const meta: Meta = { title: 'Components/Modal', parameters: { layout: 'fullscreen' } };
export default meta;

function SheetDemo({ startOpen }: { startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [repeat, setRepeat] = useState(false);
  return (
    <div className="p-6">
      <Button icon="plus" onClick={() => setOpen(true)}>
        Add spending
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add spending"
        footer={
          <Button size="lg" block onClick={() => setOpen(false)}>
            Save spending
          </Button>
        }
      >
        <div className="space-y-5">
          <Input label="Amount" prefix="$" inputMode="decimal" defaultValue="12.50" />
          <Input label="Name" defaultValue="Iced coffee" />
          <Textarea label="Note (optional)" defaultValue="Morning coffee near office" />
          <Toggle
            className="rounded-card border border-border bg-surface px-5 py-4"
            label="Repeat every month"
            description="For fixed costs like rent or phone"
            checked={repeat}
            onChange={setRepeat}
          />
        </div>
      </Modal>
    </div>
  );
}

/** Full screen on a phone (resize the canvas), centred dialog from 640 px up. */
export const Sheet: StoryObj = { render: () => <SheetDemo startOpen /> };

function ConfirmDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="p-6">
      <Button variant="danger" icon="delete" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <Modal
        variant="confirm"
        size="sm"
        open={open}
        onClose={() => setOpen(false)}
        title="Delete this spending?"
        description="Iced coffee, $12.50 on 14 Dec. This cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              Delete
            </Button>
          </>
        }
      >
        {null}
      </Modal>
    </div>
  );
}

export const Confirm: StoryObj = { render: () => <ConfirmDemo /> };
