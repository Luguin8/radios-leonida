import TrackPlayer from '@rntp/player';
import { registerRootComponent } from 'expo';

import App from './App';
import { playbackSession } from './src/radio';

TrackPlayer.registerPlaybackSession(playbackSession);
registerRootComponent(App);
