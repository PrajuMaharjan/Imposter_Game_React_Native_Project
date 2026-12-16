import { View,Text,TextInput,StyleSheet,ImageBackground,TouchableOpacity,BackHandler,ActivityIndicator,ScrollView,KeyboardAvoidingView } from 'react-native';
import { useState,useEffect,useCallback,useRef,ComponentRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useGame } from '@store/GameContext';
import RoleCard from "@components/RoleCard";
import QuitButton from "@components/QuitButton";
import { popQuestionsFromQueue,getCategoryLabel } from '@constants/GamePlayFunctions_QuestionGame';

// One player's typed answer, passed on to QuestionRevealScreen
export interface PlayerAnswer{
    name:string;
    answer:string;
}

interface QuestionRevealParams{
    crewQuestion:string;
    category:string | null;
    answers:PlayerAnswer[];
}

type RootParamList={
    Questions:undefined;
    "Question Reveal":QuestionRevealParams;
    Home:undefined;
};

type QuestionScreenProps={
    navigation:NativeStackNavigationProp<RootParamList,"Questions">;
};

type AssignedQuestion={
    name:string;
    question:string;
};

export default function QuestionScreen({navigation}:QuestionScreenProps){
    const {gameState,setGameState,questionQueue,setQuestionQueue}=useGame();
    const {playerNames,imposters,noImposterMode,shakeForNext,answerOnPhone}=gameState;
    const [currentIndex,setCurrentIndex]=useState<number>(0);
    const [isFlipped,setIsFlipped]=useState<boolean>(false);
    const [assignments,setAssignments]=useState<AssignedQuestion[] | null>(null);
    const [crewQuestion,setCrewQuestion]=useState<string>("???");
    const [category,setCategory]=useState<string | null>(null);
    const [currentAnswer,setCurrentAnswer]=useState<string>("");
    const [answers,setAnswers]=useState<PlayerAnswer[]>([]);
    const [loading,setLoading]=useState<boolean>(true);
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

    // Scrolls to the bottom so that the answer field and Next button sit above the keyboard
    // Runs when the field is focused. The delay waits for the keyboard to finish opening,
    // because scrolling before the layout has shrunk does nothing.
    const scrollToAnswer=():void=>{
        setTimeout(()=>scrollRef.current?.scrollToEnd({animated:true}),300);
    };

// Assign questions to all players
    useEffect(()=>{
        function assignQuestions():void {

            const {questions,remaining}=popQuestionsFromQueue(questionQueue);
            setQuestionQueue(remaining);

            // Shuffle the questions for randomness
            const pair=[...questions].sort(()=>Math.random()-0.5);
            const crew=pair[0];
            // If only one question is in the pair, give the same question to all players(Automatic no imposter mode)
            const odd=pair[1] ?? pair[0];

            const names=playerNames.map(p=>typeof p==="object" ? (p as {name:string}).name:p);

            // No imposter mode(10% probability)
            const noImposterTriggered=noImposterMode && Math.random()<0.1;
            
            const imposterIndices:number[]=[];
            if (!noImposterTriggered){
                const playerPool=[...Array(playerNames.length).keys()];
                for (let i=0;i<imposters;i++){
                    const randomPos=Math.floor(Math.random()*playerPool.length);
                    imposterIndices.push(playerPool[randomPos]);
                    playerPool.splice(randomPos,1);                 
                }
            }
            const assigned:AssignedQuestion[]=names.map((name,i)=>({
                    name,
                    question:imposterIndices.includes(i) ? (odd ? odd.question:"???") : (crew ? crew.question:"???")
            }));

            setCrewQuestion(crew ? crew.question:'???');
            setCategory(crew ? crew.category:null);
            setAssignments([...assigned].sort(()=>Math.random()-0.5));
            setGameState(prev=>({
                ...prev,
                imposterNames:imposterIndices.map(i=>names[i]),
            }));
            setLoading(false);
        }
        assignQuestions();
    },[]);
        
    // Disable go back from harwarebackbuttonpress
    useFocusEffect(
        useCallback(()=>{
            const backhandler=BackHandler.addEventListener('hardwareBackPress',()=>true);
            return ()=>backhandler.remove();
        },[])
    );


    const handleFlip=useCallback(():void=>{
        if(isFlipped) return;
        setIsFlipped(true);
    },[isFlipped]);

    // Next player/Navigates to Question reveal after last player 
    const handleNext=():void=>{
        if(!assignments) return;

        const updatedAnswers=answerOnPhone
            ? [...answers,{name:assignments[currentIndex].name,answer:currentAnswer.trim()}]
            : answers;

        if (currentIndex<assignments.length-1){
            setAnswers(updatedAnswers);
            setCurrentAnswer("");
            setCurrentIndex(i=>i+1);
            setIsFlipped(false);
        }else{
            navigation.navigate('Question Reveal',{crewQuestion,category,answers:updatedAnswers});
        }
    };

    // Back of card
    const renderCardBack=():React.ReactNode=>{
        if(!assignments) return null;
        const current=assignments[currentIndex];

        return(
            <View style={styles.cardBackContent}>
                {category && (
                    <Text style={styles.cardGenre}>{getCategoryLabel(category)}</Text>
                )}
                    
                <Text style={styles.cardBackTitle}>Your question</Text>
                <Text style={styles.cardQuestion}>{current.question}</Text>
            </View>
        );
    }

    // Loading State
    if(loading || !assignments){
        return(
            <ImageBackground source={require('../../../assets/Images/HomeImage.png')} style={styles.background} resizeMode="cover">
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size='large' color='white'/>
                </View>
            </ImageBackground>
        );
    }

    if(!assignments[currentIndex]){
        return null;
    }

    const current=assignments[currentIndex];
    const isLastPlayer=currentIndex===assignments.length-1;

    // The Next button is disabled until you write an answer
    const nextDisabled=answerOnPhone && currentAnswer.trim().length===0;
    
    // Main render
    return(
        <ImageBackground source={require('../../../assets/Images/HomeImage.png')} style={styles.background} resizeMode="cover">
            <KeyboardAvoidingView style={styles.overlay} behavior="padding">
                
                {/* X button*/}
                <QuitButton onConfirm={()=>navigation.reset({index:0,routes:[{name:'Home'}]})} />
                
                <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    {/*Player's name */}
                    <Text style={styles.playerName}>{current.name}</Text>
            
                    {/* Instructions */}
                    {!isFlipped && (
                        <Text style={styles.instruction}>
                            Tap the card or shake the screen to reveal your question.{"\n"}Make sure no one else sees it!
                        </Text>
                    )}

                    {/*  Le Card */}
                    <RoleCard   key={currentIndex}
                                isFlipped={isFlipped}
                                onFlip={handleFlip}
                                renderBack={renderCardBack}
                                cardBackStyle={styles.cardBackQuestion}
                                shakeForNext={shakeForNext}
                    />

                    {/* Answer field : Appears after card flip */}
                    {isFlipped && answerOnPhone && (
                        <TextInput  key={`answer-${currentIndex}`}
                                    style={styles.answerInput}
                                    value={currentAnswer}
                                    onChangeText={setCurrentAnswer}
                                    placeholder="Type your answer"
                                    placeholderTextColor="rgba(255,255,255,0.5)"
                                    maxLength={100}
                                    onFocus={scrollToAnswer}
                        />
                    )}

                    {/* Pass to Next Person / Start Discussion button*/}
                    {isFlipped && (
                        <TouchableOpacity   style={[styles.nextButton,nextDisabled && styles.nextButtonDisabled]} 
                                            onPress={handleNext}
                                            disabled={nextDisabled}
                        >
                            <Text style={styles.nextButtonText}>
                                {isLastPlayer ? 'REVEAL QUESTION':`Pass to ${assignments[currentIndex+1].name}`}
                            </Text>
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </ImageBackground>
    )
}

const styles=StyleSheet.create({
    background:{
        flex:1,
    },
    overlay:{
        flex:1,
        backgroundColor:'rgba(0,0,0,0.55)',
    },
    scrollContent:{
        flexGrow:1,
        alignItems:"center",
        paddingTop:60,
        paddingBottom:40,
        paddingHorizontal:24,
    },
    loadingContainer:{
        flex:1,
        alignItems:'center',
        justifyContent:'center',
    },
    playerName:{
        fontSize:28,
        fontWeight:'bold',
        color:'white',
        marginBottom:10,
        marginTop:30,
    },
    instruction:{
        fontSize:13,
        color:'rgba(255,255,255,0.75)',
        textAlign:'center',
        marginBottom:30,
        lineHeight:20,
    },
    cardBackQuestion:{
        backgroundColor:'#0d3b6e',
    },
    cardBackContent:{
        alignItems:"center",
        gap:12,
    },
    cardGenre:{
        fontSize:13,
        color:'rgba(255,255,255,0.6)',
        letterSpacing:2,
        textTransform:"uppercase",
        marginBottom:4,
    },
    cardBackTitle:{
        fontSize:22,
        fontWeight:'bold',
        color:'white',
        textAlign:'center',
        lineHeight:30,
    },
    cardQuestion:{
        fontSize:20,
        fontWeight:'bold',
        color:'white',
        textAlign:'center',
        lineHeight:28,
    },
    answerInput:{
        width:260,
        marginTop:20,
        fontSize:16,
        backgroundColor:'rgba(255,255,255,0.4)',
        paddingVertical:12,
        paddingHorizontal:16,
        borderRadius:12,
        borderWidth:1,
        borderColor:"rgba(255,255,255,0.4)",
        color:'white',
    },
    nextButton:{
        marginTop:24,
        backgroundColor:'rgba(255,255,255,0.2)',
        paddingVertical:14,
        paddingHorizontal:32,
        borderRadius:12,
        borderWidth:1,
        borderColor:'rgba(255,255,255,0.4)',
    },
    nextButtonDisabled:{
        opacity:0.4,
    },
    nextButtonText:{
        color:'white',
        fontSize:15,
        fontWeight:'bold',
        letterSpacing:1,
    },
});