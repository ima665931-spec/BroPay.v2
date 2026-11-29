import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type ExpoUpiAppId =
  | 'phonepe'
  | 'paytm'
  | 'mobikwik'
  | 'freecharge'
  | 'navi'
  | 'airtel'
  | 'slice'
  | 'gpay'
  | 'bhim';

export const EXPO_UPI_APPS: { id: ExpoUpiAppId; name: string; tagline: string }[] = [
  { id: 'phonepe', name: 'PhonePe', tagline: 'Instant UPI' },
  { id: 'paytm', name: 'Paytm', tagline: 'Paytm UPI' },
  { id: 'mobikwik', name: 'MobiKwik', tagline: 'Wallet & UPI' },
  { id: 'freecharge', name: 'Freecharge', tagline: 'Axis UPI' },
  { id: 'navi', name: 'Navi', tagline: 'Navi UPI' },
  { id: 'airtel', name: 'Airtel Payments', tagline: 'Airtel UPI' },
  { id: 'slice', name: 'Slice', tagline: 'Slice UPI' },
  { id: 'gpay', name: 'Google Pay', tagline: 'GPay Verified' },
  { id: 'bhim', name: 'BHIM UPI', tagline: 'NPCI Direct' },
];

export const UpiSvgIcon: React.FC<{ id: ExpoUpiAppId; size?: number }> = ({
  id,
  size = 34,
}) => {
  switch (id) {
    case 'phonepe':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#5F259F" />
          <Path
            d="M12 12.5h15.5v2.8H24v12.2h-2.9V18.8c-1.1 2.2-2.9 3.6-5 3.6-2.5 0-4.1-1.9-4.1-4.8v-2.3h2.8v2.2c0 1.3.7 2.2 1.8 2.2 1.5 0 3.2-1.8 3.9-4.4H12v-2.8z"
            fill="#FFFFFF"
          />
          <Circle cx="29.5" cy="11.5" r="2.1" fill="#FFD600" />
        </Svg>
      );
    case 'paytm':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#002970" />
          <Rect x="4" y="23" width="32" height="11" rx="4" fill="#00BAF2" />
          <Path
            d="M10.5 19V10.5h4.2c2.1 0 3.4 1.2 3.4 2.9 0 1.8-1.3 3-3.4 3h-1.6V19h-2.6z"
            fill="#FFFFFF"
          />
        </Svg>
      );
    case 'mobikwik':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#0067FF" />
          <Path
            d="M8.5 27.5L13 13h3.8l3.2 8.8L23.2 13H27l4.5 14.5h-3.8l-2.4-8.3-3.2 8.3h-4.2l-3.2-8.3-2.4 8.3H8.5z"
            fill="#FFFFFF"
          />
        </Svg>
      );
    case 'freecharge':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#E3714D" />
          <Path
            d="M23.5 9.5l-9.2 11.4h6.2l-3 9.6 9.7-12h-6.1l2.4-9z"
            fill="#FFFFFF"
          />
        </Svg>
      );
    case 'navi':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#0E1726" />
          <Path d="M11 28V12h4.2l8.6 10.2V12H28v16h-4.2l-8.6-10.2V28H11z" fill="#2ED16C" />
        </Svg>
      );
    case 'airtel':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#E40000" />
          <Path
            d="M12.5 24.5c2.2-6.8 7.4-11.8 12.6-12.5 3.1-.4 4.8 1.4 3.8 4.4-1 3-4.6 5.6-8.4 6.1-2.5.3-4.1-.7-4-2.5"
            fill="#FFFFFF"
          />
        </Svg>
      );
    case 'slice':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#6D28D9" />
          <Path d="M10.5 24.5L26 9.5l3.5 10.2L15.8 30.5 10.5 24.5z" fill="#E9D5FF" />
          <Path d="M15.8 30.5l13.7-10.8-3.2 9.8-10.5 1z" fill="#FFD600" />
        </Svg>
      );
    case 'gpay':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#1F2937" />
          <Path
            d="M29.4 20.2c0-.7-.1-1.3-.2-2H20v3.9h5.3c-.2 1.2-1 2.3-2 3v2.5h3.3c1.9-1.7 2.8-4.3 2.8-7.4z"
            fill="#4285F4"
          />
          <Path
            d="M20 29.8c2.7 0 4.9-.9 6.6-2.4l-3.3-2.5c-.9.6-2 .9-3.3.9-2.5 0-4.7-1.7-5.5-4h-3.4v2.6c1.7 3.3 5 5.4 8.9 5.4z"
            fill="#34A853"
          />
        </Svg>
      );
    case 'bhim':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="11" fill="#18181B" />
          <Path d="M18 9.5L27.5 20 18 30.5l-2.5-3.2L22 20l-6.5-7.3L18 9.5z" fill="#FF9933" />
          <Path d="M13 12L21.5 20 13 28l-2-2.7L16.5 20 11 14.7 13 12z" fill="#138808" />
        </Svg>
      );
  }
};
