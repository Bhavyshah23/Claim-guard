import { Dialog } from '@mui/material';

/** Add and edit forms open as a centered popup on every screen size. */
export default function PhonePopup({ open, onClose, children, desktopWidth = 440 }) {
  return (
    <Dialog
      className="cg-phone-popup"
      open={open}
      onClose={onClose}
      scroll="paper"
      maxWidth={false}
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1.5, sm: 3 },
            width: { xs: 'calc(100% - 24px)', sm: `min(${desktopWidth}px, calc(100% - 48px))` },
            maxWidth: desktopWidth,
            maxHeight: 'calc(100% - 24px)',
            borderRadius: '18px',
            bgcolor: '#FFFFFF',
          },
        },
      }}
    >
      {children}
    </Dialog>
  );
}
