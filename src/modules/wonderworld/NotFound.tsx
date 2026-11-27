import { LinkButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export default function NotFound() {
  return (
    <div className="px-4 py-16">
      <EmptyState
        emoji="🗺️"
        title="This path leads nowhere (yet)!"
        text="A friendly ghost mixed up the signposts. Let’s go back to WonderWorld and pick another doorway."
        action={<LinkButton to="/world">Back to WonderWorld</LinkButton>}
      />
    </div>
  );
}
