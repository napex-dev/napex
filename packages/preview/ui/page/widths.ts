// The widths the component area can have, and the device the component is told it is on: a Lightning page's columns are a desktop's.
import { MaximizeIcon, PanelLeftIcon, RectangleHorizontalIcon, SmartphoneIcon, TabletIcon } from 'lucide-react';

export const WIDTHS = [
  { label: 'Full', width: '', device: '', Icon: MaximizeIcon },
  { label: 'Phone', width: '375', device: 'phone', Icon: SmartphoneIcon },
  { label: 'Tablet', width: '768', device: 'tablet', Icon: TabletIcon },
  { label: 'Sidebar', width: '340', device: 'desktop', Icon: PanelLeftIcon },
  { label: 'Main', width: '840', device: 'desktop', Icon: RectangleHorizontalIcon },
];

export const deviceOf = (width: string) => WIDTHS.find((w) => w.width === width)?.device ?? 'desktop';
