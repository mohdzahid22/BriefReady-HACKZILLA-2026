import type { SourceChannel } from '../types/brief';

export interface SampleRequest {
  id: string;
  label: string;
  channel: SourceChannel;
  summary: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'ecommerce-redesign',
    label: 'E-Commerce Redesign Email',
    channel: 'Email',
    summary: 'Vague Shopify store refresh with missing timeline & content details',
    text: `Hi there,

We found your portfolio and love your work. We run a specialty coffee roastery (Northline Coffee) and our current Shopify site feels pretty dated and slow on phones. We want a cleaner, more modern store that highlights our monthly bean subscriptions and makes checkout much easier.

Customers should be able to pick grind type and delivery frequency, and we'd also like a wholesale inquiry form for local cafes. Ideally we'd launch sometime before our holiday promo push, and we have a couple of brand photos ready though we might need help tightening up the copy.

Can you let us know how you'd approach this and roughly what it would cost?

Thanks,
Hannah`,
  },
  {
    id: 'saas-dashboard-chat',
    label: 'SaaS Portal Slack Message',
    channel: 'Chat Message',
    summary: 'Short chat brief for a client portal with unstated auth & integrations',
    text: `Hey! Quick one — we need to build a simple client portal for our bookkeeping firm (about 45 small-business clients). Clients should log in, upload monthly receipts/PDFs, see the status of their monthly close, and message their assigned bookkeeper. Needs to work well on mobile since owners snap photos of receipts on the go. We currently track everything in Google Sheets and QuickBooks Online so it'd be huge if things synced nicely. Looking to kick off next month if possible. Let me know what you think!`,
  },
  {
    id: 'marketing-site-notes',
    label: 'Agency Discovery Call Notes',
    channel: 'Call Notes',
    summary: 'Raw call notes for a B2B product launch microsite and case studies',
    text: `Call with Marcus (VP Marketing at Veridian Robotics):
- Launching new warehouse inspection drone in Q3, needs a flagship product site separate from their old WordPress blog.
- Must include interactive spec comparison table, 3 customer case studies, demo booking flow (connected to their CRM), and downloadable PDF datasheet.
- Wants dark sleek tech look, fast load times, and ability for marketing team to edit text/case studies without calling a dev.
- Legal hasn't signed off on the final pricing numbers or customer logos yet.
- Mentioned target budget around $12k-$15k if it includes design + build, need to confirm if copywriting is in or out.`,
  },
];
