import {View,StyleSheet,ImageBackground,Alert,ScrollView,ActivityIndicator} from 'react-native';
import {useState,useEffect,useRef,useCallback} from 'react';
import {NativeStackNavigationProp} from "@react-navigation/native-stack";
import {useGame} from "@store/GameContext"
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import GenreBox from '@components/GenreBox';
import BackButton from "@components/BackButton";
import ScreenTitle from "@components/ScreenTitle";
import NextButton from "@components/NextButton";
import ConfirmModal from "@components/ConfirmModal";
import RefreshButton from "@components/RefreshButton";
import {useGameFetch} from "../../../hooks/useGameFetch";
import {WORD_GENRES,QUESTION_GENRES,Genre} from "@constants/Genres"; 
import {getWordCountByGenre,fetchGenreCounts as fetchWordGenreCounts,GenreCounts} from "@constants/GamePlayFunctions_WordGame"; 
import {getQuestionCountByGenre,fetchGenreCounts as fetchQuestionGenreCounts} from "@constants/GamePlayFunctions_QuestionGame";

type RootStackParamList={
  'Select Genre' : {players:number;imposters:number};
  Names:{players:number;imposters:number};
};

type GenreSelectScreenProps={
  navigation:NativeStackNavigationProp<RootStackParamList,"Select Genre">;
  route:RouteProp<RootStackParamList,"Select Genre">;
};

export default function GenreSelect({navigation,route}:GenreSelectScreenProps){
    const {gameState,setGameState}=useGame();

    const {loading,connectionModalVisible:fetchModalVisible,setConnectionModalVisible:setFetchModalVisible,fetchFresh,handleRetry,handleUseOffline}=useGameFetch(gameState.gameMode);

    const genres:Genre[]=gameState.gameMode==="Word" ? WORD_GENRES : QUESTION_GENRES;

    const itemName:string=gameState.gameMode==="Word" ? "word" : "question";

    const getLocalCount=(genreId:string):number=>{
        return gameState.gameMode==="Word" ? getWordCountByGenre(genreId) : getQuestionCountByGenre(genreId);
    };

    const fetchCounts=():Promise<{counts:GenreCounts;source:'remote' | 'local'}>=>{
        return gameState.gameMode==="Word" ? fetchWordGenreCounts() : fetchQuestionGenreCounts();
    };

    const validSavedGenres:string[] = Array.isArray(gameState.genre) ? gameState.genre.filter(id=>genres.some(g=>g.id===id)) : [];
    const [selected,setSelected]=useState<string[]>(validSavedGenres.length>0 ? validSavedGenres : genres.map(g=>g.id));

    const [genreCounts,setGenreCounts]=useState<GenreCounts>(
      Object.fromEntries(genres.map(g=>[g.id,getLocalCount(g.id)]))
    );

    const [fetchingCounts,setFetchingCounts]=useState<boolean>(false);
    const [countsLoading,setCountsLoading]=useState<boolean>(true);
    const [connectionModalVisible,setConnectionModalVisible]=useState<boolean>(false);

    const selectedRef=useRef(selected);
    useEffect(()=>{selectedRef.current=selected;},[selected]);

    useEffect(()=>{
      async function loadCounts(){
        const {counts,source}=await fetchCounts();
        if(source === "remote"){
            setGenreCounts(counts);
        }
        setCountsLoading(false);
      }
      loadCounts();
    },[]);

    useFocusEffect(
      useCallback(()=>{
        return ()=>{
          setGameState(prev=>({...prev,genre:selectedRef.current}));
        };
      },[])
    );

    const toggleGenre=(id:string):void=>{
        setSelected(prev=>prev.includes(id)?prev.filter(g=>g!==id):[...prev,id]);
    };

    const goToNamesScreen=():void=>{
      navigation.navigate("Names",{ players:route.params?.players,
                                    imposters:route.params?.imposters
      });
    };

    const handleNext=async():Promise<void>=>{
        if(selected.length===0){
            Alert.alert('No genre selected.','Please select at least one genre to continue');
            return;
        }
    
        selectedRef.current=selected;
        setGameState(prev=>({...prev,genre:selected}));
        const succeeded=await fetchFresh(selected);
        if(!succeeded){
          setFetchModalVisible(true);
          return;
        }
        goToNamesScreen();
    };

    const handleRefreshComplete=async():Promise<void>=>{
      setFetchingCounts(true);
      const {counts,source}=await fetchCounts();
      setFetchingCounts(false);

      if(source === "local"){
        setConnectionModalVisible(true);
      }else{
        setGenreCounts(counts);
      }
    };

    const getCount=(genreId:string):number | undefined=>{
      if(countsLoading) return undefined;
      return genreCounts[genreId] ?? 0;
    };

    const rows:Genre[][]=[];
    for (let i=0;i<genres.length;i+=2){
      rows.push(genres.slice(i,i+2));
    }

    return(
      <ImageBackground source={require('../../../assets/Images/HomeImage.png')} style={styles.background} resizeMode="cover">
    
        {/* Back button*/}
        <BackButton onPress={()=>navigation.goBack()} />

        <RefreshButton onSpinComplete={handleRefreshComplete} />

        {(fetchingCounts || loading) && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="white" />
          </View>
        )}

        <View style={styles.container}>
            <ScreenTitle style={styles.heading} label="Select Genres" />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {rows.map((row,rowIndex)=>(
                    <View key={rowIndex} style={styles.row}>
                        {row.map(genre=>(
                          <GenreBox key={genre.id}
                                    id={genre.id}
                                    label={genre.label}
                                    emoji={genre.emoji}
                                    isSelected={selected.includes(genre.id)}
                                    onPress={()=>toggleGenre(genre.id)}
                                    count={getCount(genre.id)}
                                    countLabel={`${itemName}s`}
                          />
                        ))}
                    </View>
                ))}
            </ScrollView>

            {/* Start game button*/}
            <NextButton style={styles.startButton}
                        label="NEXT"
                        onPress={handleNext}
                        disabled={selected.length===0}
            />

        </View>

        {/* Modal for connection failed scenario */}
        <ConfirmModal visible={connectionModalVisible}
                      title="Connection to server failed"
                      body={`Could not fetch updated ${itemName} count from the server. Please check your connection and try again`}
                      onDismiss={()=>setConnectionModalVisible(false)}
                      buttons={[
                        {label:'Try Again',onPress:async()=>{setConnectionModalVisible(false); await handleRefreshComplete(); },style:"default"},
                        {label:"OK",onPress:()=>setConnectionModalVisible(false),style:"cancel"}
                      ]}
        />
        
        {/* Modal for fetch failure */}
        <ConfirmModal visible={fetchModalVisible}
                      title="Connection to server failed"
                      body="Continue in offline mode or retry connection"
                      onDismiss={()=>setConnectionModalVisible(false)}
                      buttons={[
                        {label:'Retry Connection',onPress:()=>handleRetry(goToNamesScreen),style:'default'},
                        {label:"Play Offline",onPress:()=>handleUseOffline(goToNamesScreen),style:"cancel"},
                      ]}
        />

      </ImageBackground>
    );
}

const styles = StyleSheet.create({
  background:{
    flex:1,
  },
  container: {
    flex: 1,
    paddingTop:40,
    padding:20,
  },
  heading:{
    fontSize:28,
    marginBottom:30,
    marginTop:100,
  },

  row:{
    flexDirection:'row',
    gap:12,
    marginBottom:16,
  },
  scrollContent:{
    paddingBottom:20,
  },
  startButton:{
    borderRadius:8,
    marginBottom:50,
  },
  loadingOverlay:{
    ...StyleSheet.absoluteFillObject,
    backgroundColor:'rgba(0,0,0,0.5)',
    justifyContent:'center',
    alignItems:'center',
    zIndex:20,
  },
});