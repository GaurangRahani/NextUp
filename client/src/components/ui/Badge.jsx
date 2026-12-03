import Chip from './Chip';

const colorMap = {
  gray: 'cream',
  neutral: 'cream',
  blue: 'slate',
  info: 'slate',
  green: 'navy',
  success: 'navy',
  yellow: 'orange',
  warning: 'orange',
  red: 'orange-tint',
  error: 'orange-tint',
  purple: 'slate',
};

const Badge = ({ color = 'gray', children, className = '' }) => (
  <Chip variant={colorMap[color] || 'cream'} className={className}>
    {children}
  </Chip>
);

export default Badge;
