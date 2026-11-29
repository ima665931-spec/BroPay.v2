import React from 'react';
import type { UpiAppId } from '../utils/upiCheckout';
import airtelIcon from '../assets/upi/airtel.png';
import bhimIcon from '../assets/upi/bhim.png';
import freechargeIcon from '../assets/upi/freecharge.png';
import gpayIcon from '../assets/upi/gpay.png';
import mobikwikIcon from '../assets/upi/mobikwik.png';
import naviIcon from '../assets/upi/navi.png';
import paytmIcon from '../assets/upi/paytm.png';
import phonepeIcon from '../assets/upi/phonepe.png';
import sliceIcon from '../assets/upi/slice.png';

interface UpiAppIconProps {
  id: UpiAppId;
  className?: string;
}

const ANDROID_UPI_ICON_MAP: Record<UpiAppId, { src: string; label: string }> = {
  phonepe: { src: phonepeIcon, label: 'PhonePe' },
  paytm: { src: paytmIcon, label: 'Paytm' },
  mobikwik: { src: mobikwikIcon, label: 'MobiKwik' },
  freecharge: { src: freechargeIcon, label: 'Freecharge' },
  navi: { src: naviIcon, label: 'Navi' },
  airtel: { src: airtelIcon, label: 'Airtel Payments' },
  slice: { src: sliceIcon, label: 'Slice' },
  gpay: { src: gpayIcon, label: 'Google Pay' },
  bhim: { src: bhimIcon, label: 'BHIM UPI' },
};

export const UpiAppIcon: React.FC<UpiAppIconProps> = ({ id, className = 'w-9 h-9' }) => {
  const icon = ANDROID_UPI_ICON_MAP[id];
  return (
    <img
      src={icon.src}
      alt={`${icon.label} icon`}
      loading="lazy"
      decoding="async"
      className={`${className} rounded-[10px] object-cover ring-1 ring-white/15 bg-white`}
    />
  );
};
