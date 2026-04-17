import * as React from 'react';

declare module './screens/*' {
  const Screen: React.ComponentType<any>;
  export default Screen;
}
