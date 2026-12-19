require('./retired.cjs')(['meal-archive', 'meal?id=old', 'saved-meals', 'meal-compose'],'teum-meals-v1').catch(e=>{console.error(e);process.exitCode=1;});
