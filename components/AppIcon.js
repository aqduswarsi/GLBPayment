import React, { memo, useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { LinearGradient as Tile } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { art, aliases } from '../constants/iconArt';
import { colors } from '../constants/theme';

const tileColors = ['#FCFAFF', '#F3ECFF', '#E9DDFB'];
const light = ['#A572FB', '#7536C8', '#43117B'];
const dark = ['#FFFFFF', '#F6EBFF', '#D5B8FF'];

function AppIcon({ name, size = 32, tile, inverse = false, muted = false }) {
  const id = 'icon' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const drawing = art[aliases[name] || name];
  if (!drawing) return <MaterialCommunityIcons name={name} size={size} color={colors.primary} />;
  const [body, detail, accent, inset] = drawing;
  const palette = inverse ? dark : light;
  const icon = (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="55%" y2="100%">
          <Stop stopColor={palette[0]} offset="0" />
          <Stop stopColor={palette[1]} offset=".48" />
          <Stop stopColor={palette[2]} offset="1" />
        </LinearGradient>
        <LinearGradient id={id + 'gold'} x1="0%" y1="0%" x2="40%" y2="100%">
          <Stop stopColor="#FFCF61" offset="0" />
          <Stop stopColor="#FF901B" offset="1" />
        </LinearGradient>
      </Defs>
      <Path d={body} fill={muted ? '#81778E' : `url(#${id})`} />
      {detail ? <Path d={detail} fill="none" stroke={inverse ? colors.primary : colors.white}
        strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {accent ? <Path d={accent} fill={muted ? '#BAB1C5' : `url(#${id}gold)`} /> : null}
      {inset ? <Path d={inset} fill={colors.deep} /> : null}
    </Svg>
  );
  if (!tile) return icon;
  return (
    <Tile colors={tileColors} start={{ x: 0.15, y: 0 }} end={{ x: 0.8, y: 1 }}
      style={{ width: tile, height: tile, borderRadius: tile * 0.33, alignItems: 'center',
        justifyContent: 'center', borderWidth: 1, borderColor: '#E9DFF7' }}>
      {icon}
    </Tile>
  );
}

export default memo(AppIcon);
