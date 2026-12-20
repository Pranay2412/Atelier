export const ROLE_LABELS = {
  customer: 'Customer',
  artist: 'Artist',
  event_lister: 'Event lister',
  admin: 'Administrator',
};

export function getRoleNavigation(role, verificationStatus) {
  const approved = verificationStatus === 'approved';

  const links = {
    customer: [
      { label: 'My Account', to: '/dashboard' },
      { label: 'Browse Marketplace', to: '/artworks' },
      { label: 'Browse Exhibitions', to: '/exhibitions' },
    ],
    artist: [
      { label: 'Artist Dashboard', to: '/artist/dashboard' },
      {
        label: 'Manage Artworks',
        to: approved ? '/artist/dashboard#artworks' : null,
        disabled: !approved,
      },
      { label: 'Discover Exhibitions', to: '/artist/dashboard#exhibitions' },
      {
        label: 'My Applications',
        to: '/artist/dashboard#verification',
      },
    ],
    event_lister: [
      { label: 'Event Lister Dashboard', to: '/event-lister/dashboard' },
      { label: 'Manage Exhibitions', to: '/event-lister/dashboard#exhibitions' },
      { label: 'Review Applications', to: '/event-lister/dashboard#applications' },
    ],
    admin: [
      { label: 'Admin Dashboard', to: '/admin' },
      { label: 'Manage Verifications', to: '/admin' },
      { label: 'Marketplace', to: '/artworks' },
    ],
  };

  return links[role] || [];
}

export function getRoleHomeContent(user) {
  if (!user) {
    return {
      eyebrow: 'An independent art marketplace',
      title: 'Art with a point of view.',
      description:
        'Discover original works by emerging artists, chosen for their character, craft, and ability to live beautifully with you.',
      actions: [
        { label: 'Explore Marketplace', to: '/artworks', primary: true },
        { label: 'Join as an Artist', to: '/register?role=artist' },
        {
          label: 'Join as an Event Lister',
          to: '/register?role=event_lister',
        },
      ],
    };
  }

  const status = user.verificationStatus;
  const statusLabel =
    status === 'approved'
      ? 'Approved'
      : status === 'rejected'
        ? 'Rejected'
        : 'Pending verification';

  const content = {
    customer: {
      eyebrow: 'Welcome back',
      title: 'Your next original work is waiting.',
      description:
        'Browse the live marketplace, discover emerging artists, and keep your account details close at hand.',
      actions: [
        { label: 'Browse Marketplace', to: '/artworks', primary: true },
        { label: 'My Account', to: '/dashboard' },
      ],
    },
    artist: {
      eyebrow: 'Artist studio',
      title:
        status === 'approved'
          ? 'Your collection is ready.'
          : 'Your application is in progress.',
      description:
        status === 'approved'
          ? 'Manage your artworks and continue discovering original work across the marketplace.'
          : 'Your verification status is shown clearly in your dashboard. Restricted publishing actions remain unavailable until approval.',
      status: statusLabel,
      actions: [
        { label: 'Artist Dashboard', to: '/artist/dashboard', primary: true },
        {
          label: 'Manage Artworks',
          to: status === 'approved' ? '/artist/dashboard#artworks' : null,
          disabled: status !== 'approved',
        },
        {
          label: 'My Applications',
          to: '/artist/dashboard#verification',
        },
      ],
    },
    event_lister: {
      eyebrow: 'Event lister studio',
      title:
        status === 'approved'
          ? 'Your organization is verified.'
          : 'Your organization application is in progress.',
      description:
        status === 'approved'
          ? 'Review your organization details and verification record.'
          : 'Your verification status is shown clearly in your dashboard. Exhibition tools remain unavailable until approval.',
      status: statusLabel,
      actions: [
        {
          label: 'Event Lister Dashboard',
          to: '/event-lister/dashboard',
          primary: true,
        },
        { label: 'Manage Exhibitions', to: '/event-lister/dashboard#exhibitions' },
        { label: 'Review Applications', to: '/event-lister/dashboard#applications' },
      ],
    },
    admin: {
      eyebrow: 'Administrator workspace',
      title: 'Verification review is ready.',
      description:
        'Review artist and event-lister applications, monitor verification activity, and keep the marketplace moving.',
      actions: [
        { label: 'Admin Dashboard', to: '/admin', primary: true },
        { label: 'Manage Verifications', to: '/admin' },
        { label: 'Marketplace', to: '/artworks' },
      ],
    },
  };

  return content[user.role] || content.customer;
}
