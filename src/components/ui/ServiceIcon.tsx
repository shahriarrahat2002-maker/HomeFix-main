import {
  BatteryCharging,
  Cctv,
  Droplets,
  Fan,
  Flame,
  FlameKindling,
  Hammer,
  PaintRoller,
  Refrigerator,
  ThermometerSnowflake,
  Tv,
  WashingMachine,
  Wifi,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';

interface ServiceIconProps {
  name: string;
  className?: string;
}

export function ServiceIcon({ name, className = 'w-5 h-5' }: ServiceIconProps) {
  switch (name) {
    case 'Wind':
      return <Wind className={className} aria-hidden="true" />;
    case 'ThermometerSnowflake':
      return <ThermometerSnowflake className={className} aria-hidden="true" />;
    case 'Refrigerator':
      return <Refrigerator className={className} aria-hidden="true" />;
    case 'WashingMachine':
      return <WashingMachine className={className} aria-hidden="true" />;
    case 'Tv':
      return <Tv className={className} aria-hidden="true" />;
    case 'Flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'Droplets':
      return <Droplets className={className} aria-hidden="true" />;
    case 'FlameKindling':
      return <FlameKindling className={className} aria-hidden="true" />;
    case 'Wifi':
      return <Wifi className={className} aria-hidden="true" />;
    case 'Cctv':
      return <Cctv className={className} aria-hidden="true" />;
    case 'Zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'BatteryCharging':
      return <BatteryCharging className={className} aria-hidden="true" />;
    case 'Fan':
      return <Fan className={className} aria-hidden="true" />;
    case 'Hammer':
      return <Hammer className={className} aria-hidden="true" />;
    case 'PaintRoller':
      return <PaintRoller className={className} aria-hidden="true" />;
    case 'Wrench':
    default:
      return <Wrench className={className} aria-hidden="true" />;
  }
}
