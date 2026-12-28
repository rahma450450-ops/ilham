import * as T from 'three'; import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'; import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'; import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation';
Object.assign(window,{T,GLTFLoader,VRMLoaderPlugin,VRMUtils,VRMAnimationLoaderPlugin,createVRMAnimationClip}); window.ready=1;
