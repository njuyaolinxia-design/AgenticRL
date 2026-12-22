// Coordinates on the original painting. Depth is measured from the resting
// camera, so the first 3D frame projects exactly onto the HTML/SVG anchors.
export const width=2001, height=786;
export const landmarks=[
  // x, y, depth, desktop, tablet, phone, path from the previous stop
  [1035,652,1030,[845,655],[868,701],[1272,827],'M1198 761 Q1014 728 1035 652'],
  [706,605,1330,[560,584],[535,548],[837,777],'M1035 652 C855 712 851 621 706 605'],
  [811,449,1750,[860,288],[716,295],[847,299],'M706 605 C887 574 699 534 811 449'],
  [1092,445,2170,[1135,228],[1053,185],[1182,58],'M811 449 C913 544 992 428 1092 445'],
  [1534,265,1450,[1440,126],[1413,133],[1600,121],'M1092 445 C1254 469 1384 347 1534 265'],
  [1776,367,870,[1730,507],[1662,513],[1603,572],'M1534 265 Q1612 376 1776 367'],
];
