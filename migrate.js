import {createRequire} from "module";

const require=createRequire(import.meta.url);

const {initializeApp,cert}=require("firebase-admin/app");
const {getFirestore}=require("firebase-admin/firestore");
const serviceAccount=require("./serviceAccountKey.json");
const wordData=require("./assets/Datasets/WordData_Full.json");
const questionData=require("./assets/Datasets/QuestionData_Full.json");

const app=initializeApp({
    credential:cert(serviceAccount),
    projectId:"impostergame-1f5ff",
});

const db=getFirestore(app);
db.settings({
    host:"firestore.googleapis.com",
    ssl:true,
    preferRest:true,
});

async function migrateWords(){
    console.log(`Starting migration of ${wordData.length} words...`);

    const batchSize=499;
    let totalUploaded=0;

    for(let i=0;i<wordData.length;i+=batchSize){
        const batch=db.batch();
        const chunk=wordData.slice(i,i+batchSize);

        chunk.forEach(entry=>{
            const ref=db.collection("words").doc();
            batch.set(ref,{
                            word:entry.word,
                            category:entry.category,
                            hints:entry.hints.split("|").map(h=>h.trim()),
                        });
        });

        await batch.commit();
        totalUploaded += chunk.length;
        console.log(`Uploaded ${totalUploaded}/${wordData.length} words...`);
    }
    console.log("Migration complete!");
}

// Counting number of words in each genre
async function migrateCounts(){
    console.log("Computing and uploading genre counts...");
    const batch=db.batch();

    const counts=wordData.reduce((acc,entry)=>{
        acc[entry.category]=(acc[entry.category] || 0)+1;
        return acc;
    },{});

    Object.entries(counts).forEach(([category,count])=>{
        const ref=db.collection("counts").doc(category);
        batch.set(ref,{category,count});
    });

    await batch.commit();
    console.log("Counts migration complete!");
    console.log("Counts : ",counts);
}

// Checks the question data before anything is uploaded.
// Every entry needs a non-empty "question" and "category", and every category must
// have an even number of questions, because the game always draws them in pairs.
// Returns the per-category counts so migrateQuestionCounts can reuse them.
function validateQuestions(){
    const counts={};

    questionData.forEach((entry,i)=>{
        const hasQuestion=typeof entry.question==="string" && entry.question.trim()!=="";
        const hasCategory=typeof entry.category==="string" && entry.category.trim()!=="";
        if(!hasQuestion || !hasCategory){
            throw new Error(`Entry ${i} is missing a question or a category.`);
        }
        const category=entry.category.trim();
        counts[category]=(counts[category] || 0)+1;
    });

    const oddCategories=Object.entries(counts).filter(([,count])=>count%2!==0);
    if(oddCategories.length>0){
        const list=oddCategories.map(([category,count])=>`${category} (${count})`).join(", ");
        throw new Error(`These categories have an odd number of questions: ${list}`);
    }

    return counts;
}

// Uploads every question to the "questions" collection in batches of 499
// (Since Firestore's limit is 500 writes per batch). Stops first if the collection already
// has documents, because auto-generated ids mean a second run would duplicate everything.
async function migrateQuestions(){
    const existing=await db.collection("questions").limit(1).get();
    if(!existing.empty){
        throw new Error("The questions collection already has documents. Delete it in the Firebase console before migrating again.");
    }

    console.log(`Starting migration of ${questionData.length} questions...`);

    const batchSize=499;
    let totalUploaded=0;

    for(let i=0;i<questionData.length;i+=batchSize){
        const batch=db.batch();
        const chunk=questionData.slice(i,i+batchSize);

        chunk.forEach(entry=>{
            const ref=db.collection("questions").doc();
            batch.set(ref,{
                question:entry.question.trim(),
                category:entry.category.trim(),
            });
        });

        await batch.commit();
        totalUploaded+=chunk.length;
        console.log(`Uploaded ${totalUploaded}/${questionData.length} questions...`);
    }
    console.log("Questions migration complete!");
}

// Writes one document per category to "question_counts" ({category, count}).
// The category is the document id, so running this again overwrites instead of duplicating.
// Takes the counts that validateQuestions already computed.
async function migrateQuestionCounts(counts){
    console.log("Uploading question genre counts...");
    const batch=db.batch();

    Object.entries(counts).forEach(([category,count])=>{
        const ref=db.collection("question_counts").doc(category);
        batch.set(ref,{category,count});
    });

    await batch.commit();
    console.log("Question counts migration complete!");
    console.log("Counts : ",counts);
}

//  Deletes every document in "words" whose category is "abstract", plus counts/abstract.
// Deletes in batches of 499 (Firestore allows 500 writes per batch).
// Safe to run more than once: a second run finds 0 documents and does nothing harmful.
async function deleteAbstractWords(){
    const snapshot=await db.collection("words").where("category","==","abstract").get();
    console.log(`Found ${snapshot.size} abstract words.`);

    const batchSize=499;
    for(let i=0;i<snapshot.docs.length;i+=batchSize){
        const batch=db.batch();
        snapshot.docs.slice(i,i+batchSize).forEach(d=>batch.delete(d.ref));
        await batch.commit();
    }

    await db.collection("counts").doc("abstract").delete();
    console.log("Abstract words and counts/abstract deleted.");
}

async function migrate(){
    // What to migrate comes from the command line, so running the script
    // can never re-upload the words by accident.
    const target=process.argv[2];

    if(target==="words"){
        await migrateWords();
        await migrateCounts();
    }else if(target==="questions"){
        const counts=validateQuestions(); // runs first, so bad data is rejected before any upload
        await migrateQuestions();
        await migrateQuestionCounts(counts);
    }else if(target==="delete-abstract"){
        await deleteAbstractWords();
    }
    else{
        throw new Error("Usage: node migrate.js words | questions | delete-abstract");
    }
    console.log("All migrations complete!");
    process.exit(0);
}

migrate().catch(err=>{
    console.error("Migration failed : ",err);
    process.exit(1);
});