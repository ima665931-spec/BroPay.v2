import React from 'react';
import { Image, type ImageSourcePropType } from 'react-native';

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

export const EXPO_UPI_APPS: {
  id: ExpoUpiAppId;
  name: string;
  tagline: string;
  androidPackage: string;
}[] = [
  { id: 'phonepe', name: 'PhonePe', tagline: 'Instant UPI', androidPackage: 'com.phonepe.app' },
  { id: 'paytm', name: 'Paytm', tagline: 'Paytm UPI', androidPackage: 'net.one97.paytm' },
  { id: 'mobikwik', name: 'MobiKwik', tagline: 'Wallet & UPI', androidPackage: 'com.mobikwik_new' },
  { id: 'freecharge', name: 'Freecharge', tagline: 'Axis UPI', androidPackage: 'com.freecharge.android' },
  { id: 'navi', name: 'Navi', tagline: 'Navi UPI', androidPackage: 'com.naviapp' },
  { id: 'airtel', name: 'Airtel Payments', tagline: 'Airtel UPI', androidPackage: 'com.myairtelapp' },
  { id: 'slice', name: 'Slice', tagline: 'Slice UPI', androidPackage: 'indwin.c3.shareapp' },
  { id: 'gpay', name: 'Google Pay', tagline: 'GPay Verified', androidPackage: 'com.google.android.apps.nbu.paisa.user' },
  { id: 'bhim', name: 'BHIM UPI', tagline: 'NPCI Direct', androidPackage: 'in.org.npci.upiapp' },
];

const ANDROID_UPI_ICON_ASSETS: Record<ExpoUpiAppId, ImageSourcePropType> = {
  phonepe: require('../../assets/upi/phonepe.png'),
  paytm: require('../../assets/upi/paytm.png'),
  mobikwik: require('../../assets/upi/mobikwik.png'),
  freecharge: require('../../assets/upi/freecharge.png'),
  navi: require('../../assets/upi/navi.png'),
  airtel: require('../../assets/upi/airtel.png'),
  slice: require('../../assets/upi/slice.png'),
  gpay: require('../../assets/upi/gpay.png'),
  bhim: require('../../assets/upi/bhim.png'),
};

export const UpiSvgIcon: React.FC<{ id: ExpoUpiAppId; size?: number }> = ({
  id,
  size = 34,
}) => {
  return (
    <Image
      source={ANDROID_UPI_ICON_ASSETS[id]}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.275),
        backgroundColor: '#FFFFFF',
      }}
      resizeMode="cover"
    />
  );
};
