// Shared county-view behavior. Election/map types provide the election-specific
// normalization function and display helpers through the constructor argument.
const createCountyViewingDataFunction = ({
  stateCountyVoteshareFilterFunction,
  countyColumnMap,
  countyVoteshareCutoffMargin,
  electionYearToCandidateData,
  getRegionCandidateName,
  tossupPartyID,
  independentPartyID
}) => async (organizedCountyData) => {
  const stateCandidateData = {}
  const stateTotalVotes = {}

  for (const state in organizedCountyData) {
    const {mapDateData, candidateNameData} = stateCountyVoteshareFilterFunction(
      state, organizedCountyData[state], null, null, countyColumnMap, false,
      countyVoteshareCutoffMargin, electionYearToCandidateData
    )

    stateCandidateData[state] = {}
    stateTotalVotes[state] = 0
    for (const regionData of Object.values(mapDateData)) {
      stateTotalVotes[state] += regionData.totalVotes
      regionData.partyVotesharePercentages.forEach(candidateData => {
        const candidateName = getRegionCandidateName(candidateData.partyID, regionData, candidateData, candidateNameData)
        if (!stateCandidateData[state][candidateName]) stateCandidateData[state][candidateName] = {...candidateData}
        else stateCandidateData[state][candidateName].votes += candidateData.votes
      })
    }
  }

  const aggregatedMapDateData = {}
  for (const state in stateCandidateData) {
    let candidates = Object.values(stateCandidateData[state]).map(candidateData => ({
      ...candidateData, voteshare: candidateData.votes / stateTotalVotes[state] * 100
    })).filter(candidateData => !isNaN(candidateData.voteshare))
    candidates.sort((a, b) => b.voteshare - a.voteshare)
    if (countyVoteshareCutoffMargin != null) candidates = candidates.filter(c => c.voteshare >= countyVoteshareCutoffMargin)
    if (!candidates.length) { console.log("No candidate data!", state); continue }

    const partyID = candidates[0].voteshare > 0 ? candidates[0].partyID : tossupPartyID
    const margin = candidates[0].voteshare > 0 ? candidates[0].voteshare - (candidates[1]?.voteshare ?? 0) : 0
    candidates.forEach(candidateData => { if (candidateData.partyID != independentPartyID) delete candidateData.candidate })
    aggregatedMapDateData[state] = {region: state, margin, partyID, partyVotesharePercentages: candidates, totalVotes: stateTotalVotes[state]}
  }
  return aggregatedMapDateData
}
