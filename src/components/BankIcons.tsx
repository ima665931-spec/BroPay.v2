import React from 'react';
import { Building2, CreditCard, Smartphone } from 'lucide-react';
import type { PaymentMethod } from '../types/bropay';

export interface BankOrUpiBrand {
  id: string;
  shortCode: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentHex: string;
}

export function resolveMethodBadge(
  pm: Partial<Pick<PaymentMethod, 'kind' | 'label' | 'provider' | 'identifier'>>
): BankOrUpiBrand {
  const hay = `${pm.provider ?? ''} ${pm.label ?? ''} ${pm.identifier ?? ''}`.toLowerCase();

  // Indian Banks
  if (hay.includes('sbi') || hay.includes('state bank')) {
    return {
      id: 'sbi',
      shortCode: 'SBI',
      bgClass: 'bg-[#0060B2]',
      textClass: 'text-white',
      borderClass: 'border-[#004A8A]',
      accentHex: '#00B5EF',
    };
  }
  if (hay.includes('hdfc')) {
    return {
      id: 'hdfc',
      shortCode: 'HDFC',
      bgClass: 'bg-[#004C8F]',
      textClass: 'text-white',
      borderClass: 'border-[#ED232A]',
      accentHex: '#ED232A',
    };
  }
  if (hay.includes('icici')) {
    return {
      id: 'icici',
      shortCode: 'ICICI',
      bgClass: 'bg-[#B02A30]',
      textClass: 'text-white',
      borderClass: 'border-[#F37E20]',
      accentHex: '#F37E20',
    };
  }
  if (hay.includes('axis')) {
    return {
      id: 'axis',
      shortCode: 'AXIS',
      bgClass: 'bg-[#861F41]',
      textClass: 'text-white',
      borderClass: 'border-[#6E1734]',
      accentHex: '#F9D6E2',
    };
  }
  if (hay.includes('kotak')) {
    return {
      id: 'kotak',
      shortCode: 'KOTAK',
      bgClass: 'bg-[#ED1C24]',
      textClass: 'text-white',
      borderClass: 'border-[#003874]',
      accentHex: '#003874',
    };
  }
  if (hay.includes('pnb') || hay.includes('punjab national')) {
    return {
      id: 'pnb',
      shortCode: 'PNB',
      bgClass: 'bg-[#A20A3A]',
      textClass: 'text-white',
      borderClass: 'border-[#FBBC05]',
      accentHex: '#FBBC05',
    };
  }
  if (hay.includes('bob') || hay.includes('baroda')) {
    return {
      id: 'bob',
      shortCode: 'BOB',
      bgClass: 'bg-[#F26522]',
      textClass: 'text-white',
      borderClass: 'border-[#D9531E]',
      accentHex: '#FFFFFF',
    };
  }
  if (hay.includes('canara')) {
    return {
      id: 'canara',
      shortCode: 'CNB',
      bgClass: 'bg-[#0095D9]',
      textClass: 'text-white',
      borderClass: 'border-[#FFD200]',
      accentHex: '#FFD200',
    };
  }
  if (hay.includes('yes bank') || hay.includes('yesbank')) {
    return {
      id: 'yes',
      shortCode: 'YES',
      bgClass: 'bg-[#005197]',
      textClass: 'text-white',
      borderClass: 'border-[#DF1E26]',
      accentHex: '#DF1E26',
    };
  }
  if (hay.includes('indus')) {
    return {
      id: 'indus',
      shortCode: 'IBL',
      bgClass: 'bg-[#98272A]',
      textClass: 'text-white',
      borderClass: 'border-[#7E1D20]',
      accentHex: '#FDE8E8',
    };
  }
  if (hay.includes('idfc')) {
    return {
      id: 'idfc',
      shortCode: 'IDFC',
      bgClass: 'bg-[#9D1D27]',
      textClass: 'text-white',
      borderClass: 'border-[#7D141C]',
      accentHex: '#FFD6D9',
    };
  }
  if (hay.includes('union')) {
    return {
      id: 'union',
      shortCode: 'UBI',
      bgClass: 'bg-[#DA251C]',
      textClass: 'text-white',
      borderClass: 'border-[#0054A6]',
      accentHex: '#0054A6',
    };
  }
  if (hay.includes('federal')) {
    return {
      id: 'federal',
      shortCode: 'FED',
      bgClass: 'bg-[#004B87]',
      textClass: 'text-white',
      borderClass: 'border-[#FFC72C]',
      accentHex: '#FFC72C',
    };
  }

  // Indian UPI Apps / Handles
  if (hay.includes('phonepe') || hay.includes('@ybl') || hay.includes('@ibl') || hay.includes('@axl')) {
    return {
      id: 'phonepe',
      shortCode: 'Pe',
      bgClass: 'bg-[#5F259F]',
      textClass: 'text-white',
      borderClass: 'border-[#4B1B80]',
      accentHex: '#D8B4FE',
    };
  }
  if (hay.includes('gpay') || hay.includes('google pay') || hay.includes('@okicici') || hay.includes('@okhdfc') || hay.includes('@okaxis') || hay.includes('@oksbi')) {
    return {
      id: 'gpay',
      shortCode: 'GPay',
      bgClass: 'bg-white',
      textClass: 'text-neutral-900',
      borderClass: 'border-neutral-300',
      accentHex: '#4285F4',
    };
  }
  if (hay.includes('paytm') || hay.includes('@ptyes') || hay.includes('@ptaxis') || hay.includes('@ptsbi')) {
    return {
      id: 'paytm',
      shortCode: 'Paytm',
      bgClass: 'bg-[#00BAF2]',
      textClass: 'text-[#002E6E]',
      borderClass: 'border-[#0095C8]',
      accentHex: '#002E6E',
    };
  }
  if (hay.includes('bhim') || hay.includes('@upi')) {
    return {
      id: 'bhim',
      shortCode: 'BHIM',
      bgClass: 'bg-[#FF6F00]',
      textClass: 'text-white',
      borderClass: 'border-[#138808]',
      accentHex: '#138808',
    };
  }

  if (pm.kind === 'bank') {
    return {
      id: 'bank-generic',
      shortCode: 'BANK',
      bgClass: 'bg-neutral-900',
      textClass: 'text-[#FFD600]',
      borderClass: 'border-neutral-800',
      accentHex: '#FFD600',
    };
  }
  if (pm.kind === 'card') {
    return {
      id: 'card-generic',
      shortCode: 'CARD',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-700',
      borderClass: 'border-amber-300',
      accentHex: '#D97706',
    };
  }
  return {
    id: 'upi-generic',
    shortCode: 'UPI',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-300',
    accentHex: '#059669',
  };
}

interface BankOrUpiIconProps {
  kind?: PaymentMethod['kind'];
  label?: string;
  provider?: string;
  identifier?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BankOrUpiIcon: React.FC<BankOrUpiIconProps> = ({
  kind = 'upi',
  label,
  provider,
  identifier,
  size = 'md',
  className = '',
}) => {
  const brand = resolveMethodBadge({ kind, label, provider, identifier });
  const dim =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-10 h-10 rounded-xl';

  const renderGlyph = () => {
    if (brand.id === 'sbi') {
      // Classic SBI keyhole circle emblem
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#00B5EF" />
          <circle cx="12" cy="10.2" r="2.3" fill="#0060B2" />
          <rect x="11" y="12" width="2" height="8" fill="#0060B2" />
        </svg>
      );
    }
    if (brand.id === 'hdfc') {
      // Classic HDFC red & navy square frame with white cross bar
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" fill="#ED232A" />
          <rect x="6.5" y="6.5" width="11" height="11" fill="#FFFFFF" />
          <rect x="9.5" y="9.5" width="5" height="5" fill="#004C8F" />
          <rect x="11" y="3" width="2" height="18" fill="#FFFFFF" fillOpacity="0.25" />
        </svg>
      );
    }
    if (brand.id === 'icici') {
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#F37E20" />
          <path d="M9 15.5C9 11.5 11.5 8 15 7.5C13.5 10.5 13 13 13.5 16H9Z" fill="#FFFFFF" />
        </svg>
      );
    }
    if (brand.id === 'axis') {
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path d="M12 4L4.5 19H9.2L12 13.2L14.8 19H19.5L12 4Z" fill="#FFFFFF" />
          <path d="M9.6 15.5H14.4L12 11L9.6 15.5Z" fill="#861F41" />
        </svg>
      );
    }
    if (brand.id === 'kotak') {
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#FFFFFF" />
          <path d="M7.5 14.5C9.5 14.5 10.5 9.5 12 9.5C13.5 9.5 14.5 14.5 16.5 14.5" stroke="#003874" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="12" cy="14.5" r="1.5" fill="#ED1C24" />
        </svg>
      );
    }
    if (brand.id === 'gpay') {
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path fill="#4285F4" d="M20.6 12.2c0-.6-.1-1.2-.2-1.8H12v3.4h4.8c-.2 1.1-.9 2-1.8 2.6v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.4z" />
          <path fill="#34A853" d="M12 21c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H3.9v2.3C5.4 19 8.5 21 12 21z" />
          <path fill="#FBBC05" d="M6.9 13.7c-.2-.5-.3-1.1-.3-1.7s.1-1.2.3-1.7V8H3.9C3.3 9.2 3 10.6 3 12s.3 2.8.9 4l3-2.3z" />
          <path fill="#EA4335" d="M12 6.5c1.3 0 2.5.5 3.4 1.3l2.6-2.6C16.5 3.8 14.4 3 12 3 8.5 3 5.4 5 3.9 8l3 2.3c.7-2.2 2.7-3.8 5.1-3.8z" />
        </svg>
      );
    }
    if (brand.id === 'phonepe') {
      return <span className="text-xs font-black tracking-tight">Pe</span>;
    }
    if (brand.id === 'paytm') {
      return <span className="text-[9px] font-black tracking-tighter">Paytm</span>;
    }
    if (brand.id === 'bhim') {
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path d="M8 5L14 12L8 19H12L18 12L12 5H8Z" fill="#FFFFFF" />
          <path d="M11 7L16 12L11 17" stroke="#138808" strokeWidth="2" fill="none" />
        </svg>
      );
    }
    if (brand.id === 'upi-generic') {
      return <Smartphone className="w-4 h-4" />;
    }
    if (brand.id === 'card-generic') {
      return <CreditCard className="w-4 h-4" />;
    }
    if (brand.id === 'bank-generic') {
      return <Building2 className="w-4 h-4" />;
    }
    return (
      <span className="text-[9px] font-extrabold tracking-tight leading-none">
        {brand.shortCode}
      </span>
    );
  };

  return (
    <div
      title={provider || label || brand.shortCode}
      className={`${dim} ${brand.bgClass} ${brand.textClass} border ${brand.borderClass} flex items-center justify-center shrink-0 shadow-xs ${className}`}
    >
      {renderGlyph()}
    </div>
  );
};
