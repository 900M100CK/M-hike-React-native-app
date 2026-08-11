export type RootStackParamList = {
  Login: undefined;
  HikeList: undefined;
  HikeDetail: { hikeId: number };
  AddHike: { hikeId?: number };
  AddObservation: { hikeId: number; obsId?: number };
  HikeMap: { hikeId: number };
  SearchFilter: undefined;
};
