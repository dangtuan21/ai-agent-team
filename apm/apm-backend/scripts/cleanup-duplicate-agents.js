/**
 * Script to clean up duplicate agent runs in MongoDB
 * Run this in MongoDB Atlas shell or via Node.js with MongoDB client
 * 
 * This script removes duplicate agent entries where:
 * - Multiple entries exist for the same (queryId, agentName) pair
 * - Keeps the entry with status: "done" and valid durationMs
 * - Removes entries with status: "running" and no durationMs
 */

// For MongoDB Atlas shell - copy and paste this entire script
const cleanupDuplicateAgents = async () => {
  console.log("Finding duplicate agent runs...");
  
  // Find all duplicates
  const duplicates = await db.agent_runs.aggregate([
    { $group: { 
      _id: { queryId: "$queryId", agentName: "$agentName" }, 
      docs: { $push: { _id: "$_id", status: "$status", durationMs: "$durationMs" } }, 
      count: { $sum: 1 } 
    } },
    { $match: { count: { $gt: 1 } } }
  ]).toArray();
  
  console.log(`Found ${duplicates.length} duplicate groups`);
  
  let deletedCount = 0;
  let keptCount = 0;
  
  for (const group of duplicates) {
    const { queryId, agentName } = group._id;
    const docs = group.docs;
    
    // Sort to prioritize: done > running > others, with durationMs preferred
    docs.sort((a, b) => {
      if (a.status === "done" && a.durationMs) return -1;
      if (b.status === "done" && b.durationMs) return 1;
      if (a.status === "done") return -1;
      if (b.status === "done") return 1;
      return 0;
    });
    
    // Keep the first (best) document, delete the rest
    const toKeep = docs[0];
    const toDelete = docs.slice(1);
    
    console.log(`Query: ${queryId}, Agent: ${agentName}`);
    console.log(`  Keeping: ${toKeep._id} (${toKeep.status}, duration: ${toKeep.durationMs})`);
    console.log(`  Deleting ${toDelete.length} duplicates`);
    
    for (const doc of toDelete) {
      await db.agent_runs.deleteOne({ _id: doc._id });
      deletedCount++;
      console.log(`    Deleted: ${doc._id} (${doc.status})`);
    }
    
    keptCount++;
  }
  
  console.log(`\nCleanup complete!`);
  console.log(`  Kept: ${keptCount} agent entries`);
  console.log(`  Deleted: ${deletedCount} duplicate entries`);
};

// Run the cleanup
cleanupDuplicateAgents().catch(console.error);

// Alternative: Quick cleanup for running duplicates only
// Run this if you want to be more conservative
const cleanupRunningDuplicates = async () => {
  console.log("Finding and deleting 'running' duplicates...");
  
  // Find all agent runs with status "running" that have a duplicate with status "done"
  const runningDocs = await db.agent_runs.find({ status: "running" }).toArray();
  
  let deletedCount = 0;
  
  for (const doc of runningDocs) {
    const hasDone = await db.agent_runs.findOne({
      queryId: doc.queryId,
      agentName: doc.agentName,
      status: "done"
    });
    
    if (hasDone) {
      console.log(`Deleting running duplicate: ${doc._id} (${doc.queryId}/${doc.agentName})`);
      await db.agent_runs.deleteOne({ _id: doc._id });
      deletedCount++;
    }
  }
  
  console.log(`Deleted ${deletedCount} running duplicates`);
};

// Uncomment to run the conservative cleanup instead:
// cleanupRunningDuplicates().catch(console.error);
