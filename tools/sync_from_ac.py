# -*- coding: utf-8 -*-
"""Sync AC track_xiaogan.json (CAD elevation + camber + drone kerbs/aprons) -> hikc/tools/track_data.js."""
import json
import os
import sys
import numpy as np

HIKC_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(HIKC_DIR)
sys.path.insert(0, os.path.join(ROOT, 'build'))

from track_refinements import video_edge_widths

T = json.load(open(os.path.join(ROOT, 'track_xiaogan.json'), encoding='utf-8'))
C = np.array(T['center'], dtype=float)
HW = np.array(T['hw'], dtype=float)
CAM = np.array(T.get('camber', np.zeros(len(C))), dtype=float)
N = len(C)
step_ac = float(T['step'])
lap_s_ac = np.arange(N) * step_ac

# Drone-matched kerbs and 5 wide striped run-offs from AC track_refinements.py
# Note: in AC, sgn=+1 is LEFT (North/Paddock on main straight), sgn=-1 is RIGHT (South/Infield).
# In hikc (x_hikc = -x_ac, z_hikc = +z_ac), TRACK.N = (t.z, 0, -t.x) ALSO points North/Paddock (+1) on main straight!
# Therefore +1 in hikc (nrm+) maps directly to sgn=+1 in AC, and -1 in hikc (nrm-) maps to sgn=-1 in AC!
kerb_w, blue_ap, strip_ap = video_edge_widths(lap_s_ac)
kerb_pos = kerb_w[1]     # +nrm side (North/Paddock on straight, outside of right turns)
kerb_neg = kerb_w[-1]    # -nrm side (South/Infield on straight, inside of right turns)
apron_pos = np.maximum(strip_ap[1], blue_ap[1])
apron_neg = np.maximum(strip_ap[-1], blue_ap[-1])

# Mirror X for hikc coordinate frame (keeps all hikc roads, lake, stadium, parking aligned!)
# Shift elevation by -1.00m so y[0] ≈ +0.77m (exact match to original hikc ground/lake/road baseline)
C_hikc = np.column_stack([-C[:, 0], C[:, 1] - 1.00, C[:, 2]])

# Find AC index matching original hikc s=0 (pos ≈ [18.1, y, 66.0]) so all hikc pit/gantry/cameras stay aligned
d0 = np.hypot(C_hikc[:, 0] - 18.1, C_hikc[:, 2] - 66.0)
i0 = int(np.argmin(d0))
print(f"Rolling by i0={i0} (AC s={i0*step_ac:.1f}m) -> hikc pts[0]={C_hikc[i0].round(2)}")

C_r = np.roll(C_hikc, -i0, axis=0)
HW_r = np.roll(HW, -i0)
CAM_r = np.roll(CAM, -i0)
KP_r = np.roll(kerb_pos, -i0)
KN_r = np.roll(kerb_neg, -i0)
AP_r = np.roll(apron_pos, -i0)
AN_r = np.roll(apron_neg, -i0)

# Resample to uniform 1.0m step (M = 1240 points) for smooth 3D banking & sawtooth kerb generation
segs = np.hypot(np.diff(np.append(C_r[:, 0], C_r[0, 0])),
                np.diff(np.append(C_r[:, 2], C_r[0, 2])))
s_cum = np.concatenate([[0.0], np.cumsum(segs)])
L_tot = float(s_cum[-1])
STEP_OUT = 1.0
M = int(round(L_tot / STEP_OUT))
s_tgt = np.linspace(0.0, L_tot, M, endpoint=False)


def interp_loop(arr):
    return np.interp(s_tgt, s_cum, np.append(arr, arr[0]))


px = interp_loop(C_r[:, 0])
py = interp_loop(C_r[:, 1])
pz = interp_loop(C_r[:, 2])
hw_o = interp_loop(HW_r)
cam_o = interp_loop(CAM_r)
kp_o = interp_loop(KP_r)
kn_o = interp_loop(KN_r)
ap_o = interp_loop(AP_r)
an_o = interp_loop(AN_r)

# Map AC corners into hikc s coordinate (side: +1 = R in hikc convention, -1 = L)
corners_out = []
for c in T['corners']:
    # AC index rolled by -i0 -> arc length in rolled array
    idx_r = (int(c['i']) - i0) % N
    s_c = float(s_cum[idx_r])
    side_v = 1 if c['side'] == 'R' else -1
    corners_out.append({'s': round(s_c, 1), 'r': round(float(c['r']), 1), 'side': side_v})
corners_out.sort(key=lambda x: x['s'])

# Format compact JS file
lines = [
    'const TRACK_DATA = {',
    f'  length: {L_tot:.2f},',
    f'  step: {L_tot / M:.4f},',
    '  pts: ['
]
for i in range(0, M, 6):
    chunk = ','.join(f'[{px[k]:.2f},{py[k]:.3f},{pz[k]:.2f}]' for k in range(i, min(i + 6, M)))
    lines.append('    ' + chunk + (',' if i + 6 < M else ''))
lines.append('  ],')


def emit_arr(name, arr, fmt):
    lines.append(f'  {name}: [')
    for i in range(0, M, 16):
        chunk = ','.join(fmt.format(arr[k]) for k in range(i, min(i + 16, M)))
        lines.append('    ' + chunk + (',' if i + 16 < M else ''))
    lines.append('  ],')


emit_arr('hw', hw_o, '{:.2f}')
emit_arr('camber', cam_o, '{:.4f}')
emit_arr('kerbP', kp_o, '{:.2f}')
emit_arr('kerbN', kn_o, '{:.2f}')
emit_arr('apronP', ap_o, '{:.2f}')
emit_arr('apronN', an_o, '{:.2f}')

lines.append('  corners: [')
for k, c in enumerate(corners_out):
    comma = ',' if k + 1 < len(corners_out) else ''
    lines.append(f"    {{s:{c['s']},r:{c['r']},side:{c['side']}}}{comma}")
lines.append('  ]')
lines.append('};')

out_js = os.path.join(HIKC_DIR, 'tools', 'track_data.js')
with open(out_js, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines) + '\n')

print(f"Wrote {out_js}: M={M} pts, L={L_tot:.2f}m, y=[{py.min():.3f},{py.max():.3f}]m, camber=[{cam_o.min()*100:+.1f}%,{cam_o.max()*100:+.1f}%], corners={len(corners_out)}")
