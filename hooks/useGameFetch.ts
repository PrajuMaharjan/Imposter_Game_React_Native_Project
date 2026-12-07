import {useState} from "react";
import {GameMode, useGame} from "@store/GameContext";
import {fetchWordBatch} from "@constants/GamePlayFunctions_WordGame";
import {fetchQuestionBatch} from "@constants/GamePlayFunctions_QuestionGame";

type UseGameFetchResult={
    loading:boolean;
    connectionModalVisible:boolean;
    setConnectionModalVisible:(value:boolean)=>void;
    attemptFetch:()=>Promise<boolean>;
    fetchFresh:(genres?:string[])=>Promise<boolean>;
    handleRetry:(onSuccess:()=>void)=>Promise<void>;
    handleUseOffline:(onContinue:()=>void)=>void;
};

export function useGameFetch(mode:GameMode):UseGameFetchResult{
    const {gameState,wordQueue,setWordQueue,questionQueue,setQuestionQueue,setIsOffline}=useGame();
    const [loading,setLoading]=useState<boolean>(false);
    const [connectionModalVisible,setConnectionModalVisible]=useState<boolean>(false);

    // Fetch wordBatch or show modal if failed
    const attemptFetch=async(genres:string[]=gameState.genre):Promise<boolean>=>{
        setLoading(true);
        
        let source:'remote' | 'local';
        if(mode == "Word"){
            const result = await fetchWordBatch(genres,5);
            setWordQueue(result.words);
            source=result.source;
        }else{
            const result = await fetchQuestionBatch(genres,5);
            setQuestionQueue(result.questions);
            source=result.source;
        }

        setLoading(false);
        
        if(source==="local"){
            setIsOffline(true);
            return false;
        }
        setIsOffline(false);
        return true;
    };

    const checkQueueOrFetch=async():Promise<boolean>=>{
        if(mode == "Word" && wordQueue.length>0) return true;
        if(mode == "Question" && questionQueue.length>=2) return true;
        return await attemptFetch();
    };
    
    // Checks the connection again(Runs when the Retry button is pressed in the modal)
    const handleRetry = async(onSuccess:()=>void) : Promise<void> => {
        const succeded=await attemptFetch();
        if(succeded){
            setConnectionModalVisible(false);
            onSuccess();
        }
    };

    // Runs the rest of the app in offline mode (Runs when the Continue offline button is pressed)
    const handleUseOffline=(onContinue:()=>void) : void => {
        setConnectionModalVisible(false);
        onContinue();
    };

    return{
        loading,
        connectionModalVisible,
        setConnectionModalVisible,
        attemptFetch:checkQueueOrFetch,
        fetchFresh:attemptFetch,
        handleRetry,
        handleUseOffline,
    }
}