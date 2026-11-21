package model

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestGetRandomSatisfiedChannelUsesDescendingPriorityTiers(t *testing.T) {
	previousMemoryCacheEnabled := common.MemoryCacheEnabled
	common.MemoryCacheEnabled = true
	t.Cleanup(func() { common.MemoryCacheEnabled = previousMemoryCacheEnabled })

	priorities := []int64{30, 30, 20, 10}
	ids := make([]int, 0, len(priorities))
	channels := make(map[int]*Channel, len(priorities))
	for i, priority := range priorities {
		id := i + 1
		weight := uint(100)
		ids = append(ids, id)
		channels[id] = &Channel{Id: id, Priority: &priority, Weight: &weight}
	}

	channelSyncLock.Lock()
	previousChannels := channelsIDM
	previousCandidates := group2model2channels
	channelsIDM = channels
	group2model2channels = map[string]map[string][]int{"default": {"model": ids}}
	channelSyncLock.Unlock()
	t.Cleanup(func() {
		channelSyncLock.Lock()
		channelsIDM = previousChannels
		group2model2channels = previousCandidates
		channelSyncLock.Unlock()
	})

	for _, test := range []struct {
		retry   int
		wantIDs []int
	}{
		{retry: 0, wantIDs: []int{1, 2}},
		{retry: 1, wantIDs: []int{3}},
		{retry: 2, wantIDs: []int{4}},
		{retry: 10, wantIDs: []int{4}},
	} {
		channel, err := GetRandomSatisfiedChannel("default", "model", test.retry, nil)
		require.NoError(t, err)
		require.NotNil(t, channel)
		assert.Contains(t, test.wantIDs, channel.Id)
	}
}
