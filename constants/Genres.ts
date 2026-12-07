export type Genre={
    id:string;
    label:string;
    emoji:string;
};

export const WORD_GENRES:Genre[]=[
    {id:'animals',label:'Animals',emoji:'🐾'},
    {id:'fruit',label:'Fruit',emoji:'🍓'},
    {id:'food',label:'Food',emoji:'🍕'},
    {id:'objects',label:'Objects',emoji:'📦'},
    {id:'famous_people',label:'Famous People',emoji:'🌟'},
    {id:'cities',label:'Cities',emoji:'🏙️'},
    {id:'countries',label:'Countries',emoji:'🌍'},
    {id:'health',label:'Health',emoji:'❤️'},
    {id:'brands',label:'Brands',emoji:'🏷️'},
    {id:'games',label:'Games',emoji:'🎮'},
    {id:'movies',label:'Movies',emoji:'🎬'},
    {id:'sports',label:'Sports',emoji:'⚽'},
    {id:'professions',label:'Professions',emoji:'💼'},
];

export const QUESTION_GENRES:Genre[]=[
    {id:'daily_life',label:'Daily Life and Social',emoji:'🏠'},
    {id:'relationships',label:'Love & Relationships',emoji:'💕'},
    {id:'dreams_goals',label:'Dreams and Goals',emoji:'🎯'},
    {id:'food_drinks',label:'Food and Drinks',emoji:'🍔'},
    {id:'funny',label:'Funny',emoji:'😂'},
    {id:'technology',label:'Technology',emoji:'💻'},
    {id:'hobbies',label:'Hobbies',emoji:'🎨'},
    {id:'holidays',label:'Holidays',emoji:'🎉'},
    {id:'money_shopping',label:'Money and Shopping',emoji:'🛍️'},
    {id:'work_career',label:'Work and Career',emoji:'🏢'},
];