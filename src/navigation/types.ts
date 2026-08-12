export type RootStackParamList = {
  Login: undefined;
  HikeList: undefined;
  HikeDetail: { hikeId: number; isOnline?: boolean; publicHike?: any };
  AddHike: { hikeId?: number };
  AddObservation: { hikeId: number; obsId?: number };
  HikeMap: { hikeId: number; isOnline?: boolean; latitude?: number; longitude?: number; name?: string };
  SearchFilter: undefined;
};
