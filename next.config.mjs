// 카메라는 촬영하는 두 화면에서만 허용
const CAMERA_PAGES = ['/kiosk', '/admin/system/face-check'];
const policy = (camera) => [{ key: 'Permissions-Policy', value: `camera=${camera}, microphone=(), geolocation=()` }];

export default {
  agentRules: false,
  async headers() {
    return [
      { source: '/:path*', headers: policy('()') },
      ...CAMERA_PAGES.map((source) => ({ source, headers: policy('(self)') }))
    ];
  }
};
