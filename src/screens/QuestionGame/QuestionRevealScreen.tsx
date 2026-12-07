import {View,Text,StyleSheet,ImageBackground,BackHandler,ScrollView} from 'react-native';
import {useState,useCallback} from 'react';
import {useFocusEffect,RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from "@react-navigation/native-stack";
import {getCategoryLabel} from '@constants/GamePlayFunctions_QuestionGame';
import {PlayerAnswer} from './QuestionScreen';
import QuitButton from "@components/QuitButton";
import ScreenTitle from "@components/ScreenTitle";
import NextButton from "@components/NextButton";

interface QuestionRevealParams{
    crewQuestion:string;
    category:string | null;
    answers:PlayerAnswer[]; // empty when answerOnPhone is off
}

type RootParamList={
    "Question Reveal":QuestionRevealParams;
    Discussion:undefined;
    Home:undefined;
};

type QuestionRevealScreenProps={
    navigation:NativeStackNavigationProp<RootParamList,"Question Reveal">;
    route:RouteProp<RootParamList,"Question Reveal">;
};

// 0 = question hidden, 1 = question shown, 2 = question and answers shown
type RevealStage=0 | 1 | 2;

export default function QuestionRevealScreen({navigation,route}:QuestionRevealScreenProps){
    const {crewQuestion,category,answers}=route.params;
    const [stage,setStage]=useState<RevealStage>(0);
    const hasAnswers=answers.length>0;

    // Blocks the hardware back button so the round can't be replayed by going back
    useFocusEffect(
        useCallback(()=>{
            const backhandler=BackHandler.addEventListener('hardwareBackPress',()=>true);
            return ()=>backhandler.remove();
        },[])
    );

    // Advances the reveal one stage per press: question, then answers (if any),
    // then on to the Discussion screen. Answers are skipped when nobody typed any.
    const handleNext=():void=>{
        if(stage===0){
            setStage(1);
        }else if(stage===1 && hasAnswers){
            setStage(2);
        }else{
            navigation.navigate('Discussion');
        }
    };

    // Returns the label for the single button, which changes with the stage
    const getButtonLabel=():string=>{
        if(stage===0) return 'REVEAL QUESTION';
        if(stage===1 && hasAnswers) return 'SHOW ANSWERS';
        return 'START DISCUSSION';
    };

    return(
        <ImageBackground source={require('../../../assets/Images/HomeImage.png')} style={styles.background} resizeMode="cover">
            <View style={styles.overlay}>
                {/* X button */}
                <QuitButton onConfirm={()=>navigation.reset({index:0,routes:[{name:'Home'}]})} />

                <ScreenTitle label="The Real Question" style={styles.title} />

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {stage===0 ? (
                        <Text style={styles.hiddenText}>
                            Everyone except the imposter got the same question.{"\n"}Ready to see it?
                        </Text>
                    ):(
                        <View style={styles.questionBox}>
                            {category && (
                                <Text style={styles.category}>{getCategoryLabel(category)}</Text>
                            )}
                            <Text style={styles.questionText}>{crewQuestion}</Text>
                        </View>
                    )}

                    {/* All answers appear together at stage 2 */}
                    {stage===2 && (
                        <View style={styles.answersSection}>
                            <Text style={styles.answersTitle}>Answers</Text>
                            {answers.map((entry)=>(
                                <View key={entry.name} style={styles.answerRow}>
                                    <Text style={styles.answerName}>{entry.name}</Text>
                                    <Text style={styles.answerText}>{entry.answer}</Text>
                                </View>
                            ))}
                        </View>
                    )}
                </ScrollView>

                <NextButton label={getButtonLabel()} style={styles.nextButton} onPress={handleNext} />
            </View>
        </ImageBackground>
    );
}

const styles=StyleSheet.create({
    background:{
        flex:1,
    },
    overlay:{
        flex:1,
        backgroundColor:'rgba(0,0,0,0.55)',
        padding:24,
        paddingTop:60,
    },
    title:{
        fontSize:28,
        marginTop:30,
        marginBottom:20,
    },
    scrollContent:{
        paddingBottom:20,
    },
    hiddenText:{
        fontSize:16,
        color:'rgba(255,255,255,0.75)',
        textAlign:'center',
        lineHeight:24,
        marginTop:40,
    },
    questionBox:{
        backgroundColor:'rgba(255,255,255,0.15)',
        borderRadius:12,
        borderWidth:1,
        borderColor:'rgba(255,255,255,0.2)',
        padding:20,
        alignItems:'center',
        gap:10,
    },
    category:{
        fontSize:13,
        color:'rgba(255,255,255,0.6)',
        letterSpacing:2,
        textTransform:'uppercase',
    },
    questionText:{
        fontSize:22,
        fontWeight:'bold',
        color:'white',
        textAlign:'center',
        lineHeight:30,
    },
    answersSection:{
        marginTop:24,
    },
    answersTitle:{
        fontSize:18,
        fontWeight:'bold',
        color:'white',
        textAlign:'center',
        marginBottom:12,
    },
    answerRow:{
        backgroundColor:'rgba(255,255,255,0.15)',
        borderRadius:12,
        borderWidth:1,
        borderColor:'rgba(255,255,255,0.2)',
        padding:14,
        marginBottom:10,
    },
    answerName:{
        fontSize:13,
        fontWeight:'bold',
        color:'rgba(255,255,255,0.6)',
        marginBottom:4,
    },
    answerText:{
        fontSize:16,
        color:'white',
    },
    nextButton:{
        marginTop:16,
        marginBottom:50,
    },
});