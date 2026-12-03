import AddressPicker from '../../../components/ui/AddressPicker.jsx';
import { addressDetails, addressPrefix, addressReference, readAddressPin } from '../../../utils/addressReference.js';

export default function TransportPlaceInput({ point, label, bias, onSelect }) {
  const typed =
    point.placeId?.startsWith(addressPrefix) && !readAddressPin(point.placeId)
      ? point.placeId.slice(addressPrefix.length)
      : '';
  const address = point.address || typed || point.label || '';

  const handleAddressPickerChange = (event, option) => {
    const nextAddress = event.target.value;
    if (!nextAddress) {
      onSelect({ address: '', label: '', placeId: '', location: null, addressDetails: null });
      return;
    }
    const location = option?.location || readAddressPin(option?.placeId) || null;
    const placeId = option?.placeId || addressReference(nextAddress, location);
    onSelect({
      address: nextAddress,
      label: nextAddress,
      placeId,
      location,
      addressDetails: addressDetails(option),
      ...(!point.streetAddress && option?.streetAddress ? { streetAddress: option.streetAddress } : {}),
    });
  };

  return (
    <AddressPicker
      label={label + ' address'}
      value={address}
      bias={bias}
      placeholder="Search area, school stop, landmark, or pick global address..."
      onChange={handleAddressPickerChange}
    />
  );
}
