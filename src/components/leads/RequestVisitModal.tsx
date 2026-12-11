import { FluidSheetModal } from '../ui/FluidSheetModal';
import { LeadCaptureForm } from './LeadCaptureForm';

export interface RequestVisitModalProps {
  open: boolean;
  onClose: () => void;
  propertyId?: string | null;
  propertyTitle?: string | null;
}

export function RequestVisitModal({
  open,
  onClose,
  propertyId = null,
  propertyTitle = null,
}: RequestVisitModalProps) {
  return (
    <FluidSheetModal
      open={open}
      onClose={onClose}
      title="Schedule a Private Site Visit"
      subtitle={propertyTitle}
      titleId="request-visit-modal-title"
    >
      <LeadCaptureForm
        source="VISIT_REQUEST"
        propertyId={propertyId}
        propertyTitle={propertyTitle}
        submitLabel="Confirm Visit Request"
        defaultMessage={
          propertyTitle
            ? `I would like to schedule a site visit for ${propertyTitle}.`
            : 'I would like to schedule a property visit.'
        }
      />
    </FluidSheetModal>
  );
}
